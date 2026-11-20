from pathlib import Path
from xml.etree import ElementTree as ET


def main():
    contexts_dir = Path(__file__).resolve().parent / 'contexts'
    total = 0
    translated = 0
    per_file = []

    for xml_file in sorted(contexts_dir.glob('*.xml')):
        root = ET.parse(xml_file).getroot()
        f_total = 0
        f_done = 0
        for msg in root.findall('message'):
            src = msg.findtext('source', '')
            tr_el = msg.find('translation')
            if tr_el is None:
                continue
            if msg.attrib.get('numerus') == 'yes':
                nf = tr_el.find('numerusform')
                tr = nf.text if (nf is not None and nf.text) else ''
            else:
                tr = tr_el.text or ''

            f_total += 1
            if tr and tr != src:
                f_done += 1

        total += f_total
        translated += f_done
        per_file.append((xml_file.name, f_done, f_total))

    pct = (translated / total * 100) if total else 0.0
    print(f'Translated: {translated} / {total} ({pct:.1f}%) across {len(per_file)} files')


if __name__ == '__main__':
    main()
