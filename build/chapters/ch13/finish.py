"""Finalize a Chromium chapter proof, retaining its marked content and navigation."""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import tempfile
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree as ET

from pypdf import PdfReader, PdfWriter
from pypdf.generic import (
    ArrayObject, ByteStringObject, DecodedStreamObject, DictionaryObject, NameObject,
    FloatObject, NumberObject, TextStringObject,
)


TITLE = 'Gravitation | Chapter 13 | CoA University Physics Volume 1'
MATH_PREFIX = 'CoA math '


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def dictionary(**values):
    return DictionaryObject({NameObject('/' + key): value for key, value in values.items()})


def normalized(value):
    return ' '.join(str(value).split())


def tags(reference, seen=None):
    """Visit children via /K only. /P, /Pg and the parent tree are backlink graphs."""
    if seen is None:
        seen = set()
    if hasattr(reference, 'idnum'):
        if reference.idnum in seen:
            return
        seen.add(reference.idnum)
    value = reference.get_object()
    if isinstance(value, list):
        for child in value:
            yield from tags(child, seen)
    elif isinstance(value, dict):
        if '/S' in value:
            yield value
        if '/K' in value:
            yield from tags(value.raw_get('/K'), seen)


SYMBOLS = {
    '+': 'plus', '−': 'minus', '–': 'minus', '-': 'minus', '=': 'equals',
    '×': 'times', '·': 'dot', '/': 'over', '→': 'approaches', '⇒': 'implies',
    '≫': 'much greater than', '≪': 'much less than', '>': 'greater than',
    '⊥': 'perpendicular', '∑': 'sum', '∫': 'integral', '′': 'prime',
    '|': 'vertical bar', '(': 'open parenthesis', ')': 'close parenthesis',
    '[': 'open bracket', ']': 'close bracket', '°': 'degrees',
    'θ': 'theta', 'ω': 'omega', 'α': 'alpha', 'τ': 'tau', 'π': 'pi',
    'λ': 'lambda', 'σ': 'sigma', 'μ': 'mu', 'Σ': 'capital sigma', 'Δ': 'delta',
}

UNIT_TEXT = {
    'm': 'meters', 's': 'seconds', 'm?': 'meters?', 's?': 'seconds?',
    'kg': 'kilograms', 'rad': 'radians', 'rad/s': 'radians per second',
    'm/s': 'meters per second', 'kg-m': 'kilogram meters', 'N-m': 'newton meters',
    'kN': 'kilonewtons', 'N': 'newtons', 'J': 'joules', 'W': 'watts',
    'cm': 'centimeters', 'rev': 'revolutions', 'rev/min': 'revolutions per minute',
    'rpm': 'revolutions per minute', 'min': 'minutes',
}


def linear_math(element, *, script=False):
    """Linearize the presentation MathML forms in this chapter; retain the XML as well."""
    name = element.tag.rsplit('}', 1)[-1]
    token = normalized(element.text or '')
    if name == 'mo' and (token, element.get('aria-label')) in {('×', 'cross'), ('·', 'multiplied by')}:
        return element.get('aria-label')
    if name in {'mi', 'mn', 'mo', 'mtext'}:
        if name == 'mtext' and not script and token in UNIT_TEXT:
            return UNIT_TEXT[token]
        return SYMBOLS.get(token, token)
    if name == 'menclose':
        inside = ' '.join(linear_math(child, script=script) for child in element)
        notation = element.get('notation', 'longdiv')
        if 'strike' in notation:
            return f'cancelled {inside} end cancellation'
        return f'{notation} {inside}'
    if name == 'mspace':
        return ''
    children = list(element)
    if name in {'math', 'mstyle', 'mrow', 'mtd', 'mtr', 'mtable'}:
        children_text = [linear_math(child, script=script) for child in children]
        separator = ' ; next row ; ' if name == 'mtable' else ' '
        return separator.join(item for item in children_text if item)
    if name == 'msqrt':
        return 'square root of ' + ' '.join(map(linear_math, children)) + ' end root'
    if name == 'mfrac':
        return f'fraction {linear_math(children[0])} over {linear_math(children[1])} end fraction'
    base = linear_math(children[0], script=script) if children else ''
    arguments = [linear_math(child, script=True) for child in children[1:]]
    if name == 'mover':
        accent = ''.join(children[1].itertext()).strip()
        if accent in ('→', '⃗'):
            return 'vector ' + base
        if accent in ('^', 'ˆ', '̂'):
            return base + ' hat'
        if accent in ('–', '¯', '‾'):
            return base + ' bar'
        return f'{base} with {arguments[0]} above'
    if name == 'munder':
        return f'{base} with lower limit {arguments[0]} end limit'
    if name == 'munderover':
        return f'{base} from {arguments[0]} to {arguments[1]} end limits'
    if name in ('msub', 'msubsup'):
        base += f' subscript {arguments.pop(0)} end subscript'
    if name in ('msup', 'msubsup'):
        power = arguments[0]
        if power in ('2', '3', 'prime'):
            return base + {'2': ' squared', '3': ' cubed', 'prime': ' prime'}[power]
        return f'{base} to the power {power} end power'
    if name == 'msub':
        return base
    raise ValueError(f'Unhandled MathML element {name!r}. Extend its linearization before printing.')


def add_math_file(writer, key, xml):
    data = xml.encode('utf-8')
    stream = DecodedStreamObject()
    stream.set_data(data)
    embedded = stream.flate_encode()
    embedded.update(dictionary(Type=NameObject('/EmbeddedFile'), Subtype=NameObject('/application/mathml+xml'),
                               Params=dictionary(Size=NumberObject(len(data)),
                                                 CheckSum=ByteStringObject(hashlib.md5(data).digest()))))
    stream_ref = writer._add_object(embedded)
    filename = TextStringObject(f'math-{key}.mml')
    spec = dictionary(Type=NameObject('/Filespec'), F=filename, UF=filename,
                      Desc=TextStringObject('Original MathML'), AFRelationship=NameObject('/Supplement'),
                      EF=dictionary(F=stream_ref, UF=stream_ref))
    return writer._add_object(spec)


def repair_math(writer, records):
    root = writer.root_object
    tree = root.get('/StructTreeRoot')
    require(tree is not None, 'raw.pdf is untagged. Enable tagged Chromium PDF printing.')
    indexed = {str(item['key']): item['xml'] for item in records}
    require(len(indexed) == len(records) == 364, f'Expected 364 unique math keys. Received {len(indexed)}.')
    found = Counter()
    for tag in tags(tree):
        label = normalized(tag.get('/Alt', ''))
        if not label.startswith(MATH_PREFIX):
            continue
        key = label[len(MATH_PREFIX):]
        require(key in indexed, f'Unknown PDF formula marker {label!r}.')
        require(tag.get('/S') in ('/Figure', '/Formula'),
                f'PDF formula marker {label!r} on unexpected structure type {tag.get("/S")}.')
        xml = indexed[key]
        formula = ET.fromstring(xml)
        require(formula.tag == '{http://www.w3.org/1998/Math/MathML}math', f'Missing MathML namespace at {key}.')
        speech = normalized(linear_math(formula))
        require(speech, f'Empty linearized formula at {key}.')
        tag.update(dictionary(S=NameObject('/Formula'), Alt=TextStringObject(speech),
                              AF=ArrayObject([add_math_file(writer, key, xml)])))
        found[key] += 1
    missing = [key for key in indexed if not found[key]]
    duplicate = [key for key in found if found[key] != 1]
    require(not missing and not duplicate,
            f'Chromium math marker failure: {sum(found.values())} labels, {len(missing)} missing '
            f'(first {missing[:12]}), {len(duplicate)} duplicates (first {duplicate[:12]}). '
            'Apply a single role=img and aria-label="CoA math KEY" to each visible atomic '
            'math wrapper after pagination. Confirm each such name in the browser accessibility tree.')
    return indexed


def outline_nodes(reference):
    while reference:
        node = reference.get_object()
        yield node
        if '/First' in node:
            yield from outline_nodes(node.raw_get('/First'))
        reference = node.get('/Next')


def fix_headings(writer, headings):
    top = writer.root_object.get('/Outlines')
    require(top is not None, 'raw.pdf has no bookmarks. Enable outline generation in Chromium.')
    nodes = list(outline_nodes(top.get_object().get('/First')))
    require(len(nodes) == len(headings), f'Browser produced {len(nodes)} bookmarks for {len(headings)} headings.')
    for node, title in zip(nodes, headings):
        require(isinstance(title, str) and normalized(title), f'Invalid bookmark title {title!r}')
        node[NameObject('/Title')] = TextStringObject(normalized(title))


def dest_id(name):
    return str(name).removeprefix('/')


def fix_destinations(writer, locator, ids, positions):
    located = {dest_id(k): v for k, v in locator.named_destinations.items()}
    missing = sorted(set(ids) - set(located))
    require(not missing, f'Locator PDF missing {len(missing)} source IDs. First IDs: {missing[:12]}. '
            'Link each rendered ID from the appended locator index before printing locations.pdf.')
    root = writer.root_object
    if '/Dests' not in root:
        root[NameObject('/Dests')] = DictionaryObject()
    for key in sorted(set(ids)):
        destination = located[key]
        page = locator.get_destination_page_number(destination)
        require(0 <= page < len(writer.pages), f'Fragment {key} resolved to an index page ({page+1}).')
        coordinates = destination.dest_array[1:]
        # Chromium's generated name index measures from the printable content
        # origin. /XYZ coordinates in a standalone PDF measure from the paper.
        item = positions.get(key)
        if item and coordinates[0] == '/XYZ':
            require(page + 1 == item['page'], f'Locator/DOM page mismatch for {key}')
            left, top = item['box'][:2]
            coordinates = [coordinates[0], FloatObject(44 + left), FloatObject(float(writer.pages[page].mediabox.top) - 37 - top), coordinates[3]]
        root['/Dests'][NameObject('/' + key)] = ArrayObject([writer.pages[page].indirect_reference, *coordinates])


def annotation_links(pdf, ids, external, *, repair=False):
    local, web = 0, 0
    for i, page in enumerate(pdf.pages, 1):
        for ref in page.get('/Annots', []):
            link = ref.get_object()
            if link.get('/Subtype') != '/Link':
                continue
            action = link.get('/A', {})
            if hasattr(action, 'get_object'):
                action = action.get_object()
            target = link.get('/Dest', action.get('/D'))
            if target is not None:
                require(isinstance(target, str) and dest_id(target) in ids,
                        f'Page {i} points to unknown chapter destination {target}.')
                local += 1
                continue
            uri = str(action.get('/URI', ''))
            url = urlsplit(uri)
            if repair and url.hostname == 'volume-reference.invalid':
                key = unquote(url.path.lstrip('/'))
                require(key in external, f'Supply a verified standalone externalTargets URL for {key}.')
                uri = external[key]
                action[NameObject('/URI')] = TextStringObject(uri)
                url = urlsplit(uri)
            require(url.scheme in ('http', 'https') and url.hostname and
                    url.hostname not in ('localhost', '127.0.0.1') and not url.hostname.endswith('.invalid'),
                    f'Page {i} has unusable external link: {uri!r}.')
            web += 1
    require(local and web, 'Expected both internal and external chapter links.')
    return local, web


def number_tree(node):
    if '/Nums' in node:
        numbers = node['/Nums']
        yield from zip(numbers[::2], numbers[1::2])
    for child in node.get('/Kids', []):
        yield from number_tree(child.get_object())


def verify(path, report, formulas):
    pdf = PdfReader(path)
    root = pdf.root_object
    require(str(root['/Lang']) == 'en-US' and pdf.metadata.title == TITLE, 'Language or title missing.')
    require(len(pdf.pages) == report['pages'], 'Unexpected page count after finalization.')
    require(root['/MarkInfo'].get('/Marked') and '/ParentTree' in root['/StructTreeRoot'], 'Missing tag associations.')
    ids = set(report['ids'])
    dests = {dest_id(k): v for k, v in pdf.named_destinations.items()}
    require(ids <= dests.keys(), f'Missing {len(ids - dests.keys())} final destinations.')
    require(all(0 <= pdf.get_destination_page_number(dests[k]) < len(pdf.pages) for k in ids), 'Bad PDF destinations.')
    verify_links = annotation_links(pdf, ids, {})
    nodes = list(outline_nodes(root['/Outlines']['/First']))
    require([str(n['/Title']) for n in nodes] == list(map(normalized, report['headings'])), 'Bookmark mismatch.')
    images = []
    embedded = {}
    parents = dict(number_tree(root['/StructTreeRoot']['/ParentTree']))
    for tag in tags(root['/StructTreeRoot']):
        if tag.get('/S') == '/Figure' and '/Alt' in tag:
            images.append(normalized(tag.get('/Alt', '')))
        elif tag.get('/S') == '/Formula':
            require(tag.get('/Alt') and '/AF' in tag, 'Formula without speech or MathML.')
            # Chrome marks each math SVG as one object on its page. Keeping the
            # original MCID also preserves its association to visible PDF ink.
            mcid = tag.get('/K')
            require(isinstance(mcid, int) and '/Pg' in tag, 'Formula has no page marked-content ID.')
            mapping = parents[tag['/Pg']['/StructParents']].get_object()
            require(mapping[mcid].idnum == tag.indirect_reference.idnum, 'Broken formula parent-tree association.')
            entry = tag['/AF'][0].get_object()
            require(entry['/AFRelationship'] == '/Supplement', 'Unexpected formula association.')
            key = str(entry['/UF']).removeprefix('math-').removesuffix('.mml')
            require(key not in embedded, f'Duplicate formula structure {key}.')
            embedded[key] = entry['/EF']['/F'].get_data().decode('utf-8')
    require(embedded == formulas, 'Final formula attachments differ from the original MathML.')
    require(list(embedded) == list(formulas), 'Formula reading order differs from source.')
    expected_images = list(map(normalized, report['imageAlts']))
    require(len(expected_images) == len(report["sourceSequence"]["images"]) and all(expected_images), 'Expected an accessible description for each placed artwork.')
    require(images == expected_images, f'Figure tag mismatch: {len(images)} PDF figures, '
            f'{len(expected_images)} source figures; missing {list((Counter(expected_images)-Counter(images)).elements())[:2]}.')
    leaves = []
    for tag in tags(root['/StructTreeRoot']):
        role = str(tag['/S']).lstrip('/')
        if role == 'Formula':
            name = str(tag['/AF'][0].get_object()['/UF'])
            leaves.append('M:' + name.removeprefix('math-').removesuffix('.mml'))
        elif role == 'Figure' and tag.get('/Alt'):
            leaves.append('I:' + normalized(tag['/Alt']))
        elif role in {'H1','H2','H3','H4','H5','H6','Caption','Table','TR','TH','TD'}:
            leaves.append(role.upper())
        if role == 'TH':
            require(any(a.get('/Scope') in ('/Row','/Column','/Both') for a in tag['/A']), 'Missing PDF table-header association')
    if leaves != report['leafSequence']:
        import difflib
        diff = [(tag, leaves[a:a+3], report['leafSequence'][c:c+3]) for tag,a,b,c,d in difflib.SequenceMatcher(None,leaves,report['leafSequence'],autojunk=False).get_opcodes() if tag != 'equal']
        raise ValueError(f'Semantic order disagrees: {diff[:8]}')
    require(leaves == report['leafSequence'], 'PDF heading, formula, art, caption or cell tag order differs from the reader source')
    return f'{len(pdf.pages)} pages, {len(ids)} fragments, {len(nodes)} bookmarks, {verify_links[0]} internal and {verify_links[1]} external link rectangles, {len(images)} artwork tags, {len(embedded)} formula tags with exact MathML'


def restore_empty_table_cells(writer, report):
    """Restore the blank positions Chromium omits from the material-property table."""
    tables = [n for n in tags(writer.root_object['/StructTreeRoot']) if n.get('/S') == '/Table']
    require(len(tables) == len(report['tables']), 'Table count mismatch')
    for table, data in zip(tables, report['tables']):
        rows = [n for n in tags(table) if n.get('/S') == '/TR']
        require(len(rows) == len(data['cellPresence']), 'Table row count mismatch')
        for row, present in zip(rows, data['cellPresence']):
            kids = row['/K']
            if len(kids) == len(present):
                continue
            require(len(kids) == sum(present), 'Missing a populated PDF table cell')
            cells = iter(kids)
            restored = ArrayObject()
            for populated in present:
                if populated:
                    restored.append(next(cells))
                else:
                    empty = dictionary(Type=NameObject('/StructElem'), S=NameObject('/TD'), P=row.indirect_reference)
                    restored.append(writer._add_object(empty))
            row[NameObject('/K')] = restored


def label_escape_callout_sections(writer, raw_path, report):
    """Give the three existing sibling containers explicit PDF section roles."""
    import pdfplumber
    from collections import defaultdict

    pos = report['positions']['m58347--fs-id1168329137123']
    page_number = pos['page']
    with pdfplumber.open(raw_path, pages=[page_number]) as doc:
        content = defaultdict(list)
        for char in doc.pages[0].chars:
            if char.get('mcid') is not None:
                content[char['mcid']].append(char['text'])
    by_id = {key: ''.join(value) for key,value in content.items()}
    page = writer.pages[page_number-1]
    parents = dict(number_tree(writer.root_object['/StructTreeRoot']['/ParentTree']))
    mapping = parents[page['/StructParents']].get_object()

    def tagged_text(text, *, prefix=False):
        keys = [k for k,v in by_id.items() if (v.startswith(text) if prefix else v==text)]
        require(len(keys)==1, 'Expected one tagged text run for '+text)
        return mapping[keys[0]].get_object()

    def heading_group(text):
        tag = tagged_text(text)
        while tag.get('/S')!='/H3':
            require('/P' in tag, 'Missing H3 for '+text)
            tag = tag['/P']
        return tag['/P']

    def label(tag, title):
        tag[NameObject('/S')] = NameObject('/Sect')
        tag[NameObject('/T')] = TextStringObject(title)

    first = heading_group('Example 13.7')
    note = heading_group('Interactive')
    check = heading_group('Check Your Understanding 13.4')
    parent = note['/P']
    require(parent.indirect_reference == check['/P'].indirect_reference, 'Interactive and understanding check must be siblings')
    children = [obj.get_object() for obj in parent['/K']]
    idx = [obj.indirect_reference for obj in children].index(note.indirect_reference)
    require(idx>0 and children[idx+1].indirect_reference==check.indirect_reference, 'Unexpected order around the escape-velocity note')
    end_example = children[idx-1]
    last = tagged_text('In this slingshot technique',prefix=True)
    while last.indirect_reference != end_example.indirect_reference:
        require('/P' in last,'Significance is outside the preceding example section.')
        last=last['/P']
    label(first,'Example 13.7')
    if first.indirect_reference!=end_example.indirect_reference:
        label(end_example,'Example 13.7 (continued)')
    label(note,'Interactive — Escape velocity')
    label(check,'Check Your Understanding 13.4')


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('build_dir', type=Path)
    args.add_argument('output_pdf', type=Path)
    paths = args.parse_args()
    build, output = paths.build_dir, paths.output_pdf
    report = json.loads((build / 'report.json').read_text('utf-8-sig'))
    raw = PdfReader(build / 'raw.pdf')
    require(report['pages'] == len(raw.pages), 'Browser pagination disagrees with raw.pdf.')
    writer = PdfWriter(clone_from=raw)
    writer.pdf_header = '%PDF-2.0'
    label_escape_callout_sections(writer,build/'raw.pdf',report)
    writer.root_object[NameObject('/Lang')] = TextStringObject('en-US')
    writer.add_metadata({'/Title': TITLE, '/Author': 'OpenStax | Samuel J. Ling, Jeff Sanny, and William Moebs', '/Subject': 'CoA standalone Chapter 13 layout review'})
    formulas = repair_math(writer, report['mathRecords'])
    restore_empty_table_cells(writer, report)
    fix_destinations(writer, PdfReader(build / 'locations.pdf'), report['ids'], report['positions'])
    fix_headings(writer, report['headings'])
    annotation_links(writer, set(report['ids']), report.get('externalTargets', {}), repair=True)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent, suffix='.pdf', delete=False) as temp:
        stage = Path(temp.name)
    try:
        writer.write(stage)
        result = verify(stage, report, formulas)
        stage.replace(output)
        print(result)
    finally:
        stage.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
