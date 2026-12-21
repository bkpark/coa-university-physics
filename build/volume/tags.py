"""Join tagged source subtrees, keeping MCID, link-object and table-header associations."""
import json
from pathlib import Path
from collections import defaultdict
from pypdf.generic import (ArrayObject as A,DictionaryObject as D,NameObject as N,
    NumberObject as I,TextStringObject as T,NullObject,IndirectObject)
def dictionary(**values):return D({N('/'+k):v for k,v in values.items()})
class Tags:
    def __init__(self,w):
        self.accepted_ids=json.loads(Path(__file__).with_name('table-structure-ids.json').read_bytes());self.positions=defaultdict(int)
        self.w=w;self.root=dictionary(Type=N('/StructTreeRoot'));self.ref=w._add_object(self.root)
        self.body=dictionary(Type=N('/StructElem'),S=N('/Document'),P=self.ref,Lang=T('en'),K=A())
        self.root[N('/K')]=w._add_object(self.body);self.parents=[];self.names={};self.alts=[]
    def add(self,part,r,pages,annotations):
        tree=r.root_object['/StructTreeRoot'];doc=tree['/K'];group=doc['/K']
        partial=part in ('front','back','appendix','answers')
        selected=[doc.raw_get('/K')]
        keep_ids=set()
        def represented(ref,pg=None):
            o=ref.get_object()
            if isinstance(o,A):
                hits=[represented(item,pg) for item in o]
                return any(hits)
            if not isinstance(o,D):return pg in pages
            if '/Pg' in o:pg=o.raw_get('/Pg').idnum
            if o.get('/Type')=='/OBJR':return o.raw_get('/Obj').idnum in annotations and pg in pages
            if o.get('/Type')=='/MCR':return pg in pages
            visible=represented(o.raw_get('/K'),pg) if '/K' in o else pg in pages
            if visible:keep_ids.add(ref.idnum)
            return visible
        if partial:represented(selected[0])
        mapped={};local=defaultdict(list);pending=[];w=self.w
        def copy(ref,parent,table=None,pg=None):
            o=ref.get_object()
            if isinstance(o,A):return A([v for x in o if (v:=copy(x,parent,table,pg)) is not None])
            if not isinstance(o,D):return o.clone(w) if not partial or pg in pages else None
            if '/Pg' in o:pg=o.raw_get('/Pg').idnum
            kind=o.get('/Type')
            if partial and ((kind in ('/OBJR','/MCR') and pg not in pages) or (kind=='/StructElem' and ref.idnum not in keep_ids)):return None
            if kind in ('/OBJR','/MCR'):
                out=dictionary(Type=N(kind),Pg=pages[o.raw_get('/Pg').idnum])
                if kind=='/OBJR':out[N('/Obj')]=annotations[o.raw_get('/Obj').idnum]
                else:out[N('/MCID')]=o['/MCID']
                return out
            assert kind=='/StructElem',kind
            out=D();dst=w._add_object(out);mapped[ref.idnum]=dst
            if o.get('/S')=='/Table':table=ref.idnum
            for k in o:
                if k not in ('/P','/K','/Pg','/ID'):out[k]=o.raw_get(k).clone(w)
            out[N('/P')]=parent
            if '/Alt' in o:self.alts.append(str(o['/Alt']))
            if '/Pg' in o and pg in pages:out[N('/Pg')]=pages[pg]
            if '/ID' in o:
                old=str(o['/ID']);role,new=self.accepted_ids[part][self.positions[part]]
                assert role==str(o['/S']) and new not in self.names
                self.positions[part]+=1
                local[(table,old)].append(new);self.names[new]=dst;out[N('/ID')]=T(new)
            if '/A' in out:
                attrs=out['/A'] if isinstance(out['/A'],A) else [out['/A']]
                for attr in attrs:
                    if '/Headers' in attr:pending.append((attr,table,list(attr['/Headers'])))
            if '/K' in o:out[N('/K')]=copy(o.raw_get('/K'),dst,table,pg)
            return dst
        for child in selected:self.body['/K'].append(copy(child,self.body.indirect_reference))
        unpaired=[]
        for attr,table,refs in pending:
            keys=[]
            for key in refs:
                candidates=local.get((table,str(key)),[])
                if not candidates:
                    candidates=[name for (t,k),lst in local.items() if k==str(key) for name in lst]
                if candidates:keys.append(T(candidates[0]))
                else:unpaired.append(str(key))
            if keys:attr[N('/Headers')]=A(keys)
            else:attr.pop('/Headers',None)
        srctree=tree['/ParentTree']['/Nums'];nums={int(srctree[i]):srctree[i+1] for i in range(0,len(srctree),2)}
        for key,mapping,field in [('/StructParents',pages,'page'),('/StructParent',annotations,'annotation')]:
            for objid,dst in mapping.items():
                src=r.get_object(objid)
                if key not in src:continue
                old=int(src[key]);v=nums[old]
                if isinstance(v.get_object(),A):
                    target=A([NullObject() if isinstance(z.get_object(),NullObject) else mapped[z.idnum] for z in v.get_object()])
                else:target=mapped[v.idnum]
                dst.get_object()[N(key)]=I(len(self.parents));self.parents.append(target)
        return dict(elements=len(mapped),table_ids=sum(map(len,local.values())),unresolved_source_headers=sorted(set(unpaired)))
    def finish(self):
        assert all(self.positions[k]==len(v) for k,v in self.accepted_ids.items())
        nums=A()
        for i,v in enumerate(self.parents):nums.extend([I(i),v])
        self.root[N('/ParentTree')]=self.w._add_object(dictionary(Nums=nums))
        self.root[N('/ParentTreeNextKey')]=I(len(self.parents))
        names=A()
        for k,v in sorted(self.names.items()):names.extend([T(k),v])
        self.root[N('/IDTree')]=self.w._add_object(dictionary(Names=names))
        self.w.root_object[N('/StructTreeRoot')]=self.ref
