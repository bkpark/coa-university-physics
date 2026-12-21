from pathlib import Path
import io,hashlib,json
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from pypdf import PdfReader,PdfWriter
from pypdf.generic import NameObject as N,DictionaryObject as D,NumberObject as I,ArrayObject as A,TextStringObject as T
from sources import OUT
qa=OUT/'qa';original=qa/'answer-key-before-cover.pdf';target=qa/'with-cover.pdf'
if target.exists():raise FileExistsError(target)
w=PdfWriter(clone_from=original);root=w.root_object
buf=io.BytesIO();c=Canvas(buf,pagesize=(612,792),pageCompression=1)
ink=HexColor('#172c39');accent=HexColor('#215674')
def mark(role,id):c.addLiteral(f'/{role} <</MCID {id}>> BDC')
def end():c.addLiteral('EMC')
mark('H1',0);c.setFillColor(ink);c.setFont('Times-Roman',60);c.drawString(60,565,'University Physics');end()
mark('P',1);c.setFillColor(accent);c.setFont('Helvetica',22);c.drawString(62,520,'Volume 1');end()
c.addLiteral('/Artifact BMC');c.setStrokeColor(accent);c.setLineWidth(1);c.line(62,483,550,483);end()
mark('P',2);c.setFillColor(ink);c.setFont('Helvetica',19);c.drawString(62,119,'College of Alameda Edition');end()
mark('P',3);c.setFillColor(accent);c.setFont('Helvetica',13);c.drawString(62,94,'Version 1.0');end()
c.showPage();c.save();buf.seek(0);cr=PdfReader(buf);pg=w.insert_page(cr.pages[0],0);blank=w.insert_blank_page(612,792,1)
tree=root['/StructTreeRoot'];doc=tree['/K'];k=doc['/K'];nextkey=int(tree['/ParentTreeNextKey']);pg[N('/StructParents')]=I(nextkey);pg[N('/Tabs')]=N('/S')
def node(role,parent,children):
 el=D({N('/Type'):N('/StructElem'),N('/S'):N('/'+role),N('/P'):parent,N('/Pg'):pg.indirect_reference,N('/K'):children});return w._add_object(el)
sect=node('Sect',doc.indirect_reference,A());k.insert(0,sect);children=sect.get_object()['/K']
for i,role in enumerate(['H1','P','P','P']):children.append(node(role,sect,I(i)))
tree['/ParentTree']['/Nums'].extend([I(nextkey),w._add_object(A(children))]);tree[N('/ParentTreeNextKey')]=I(nextkey+1)
nums=root['/PageLabels']['/Nums'];orig=list(nums);nums.clear();nums.extend([I(0),D({N('/P'):T('')})])
for i in range(0,len(orig),2):nums.extend([I(int(orig[i])+2),orig[i+1]])
assert root.get('/PageLayout')=='/TwoPageRight'
with target.open('xb') as f:w.write(f)
print(target,len(w.pages))