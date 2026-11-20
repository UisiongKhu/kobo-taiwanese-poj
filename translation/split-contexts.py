from xml.etree import ElementTree as ET
from pathlib import Path
import argparse


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('file', type=Path, help='Path to the .ts file')
    parser.add_argument(
        '--comment', type=str, default=None, help='Value for the <extracomment> tag'
    )

    args = parser.parse_args()
    file_path = args.file
    comment = args.comment

    tree = ET.parse(file_path)
    root = tree.getroot()

    current_path = Path(__file__).parent.absolute()
    contexts_dir = current_path / 'contexts'
    contexts_dir.mkdir(parents=True, exist_ok=True)

    for new_context in root.findall('context'):
        name_elem = new_context.find('name')
        if name_elem is None or not name_elem.text:
            continue

        output_path = contexts_dir / f'{name_elem.text}.xml'
        print(output_path)

        if not output_path.exists():
            ET.ElementTree(new_context).write(
                output_path, encoding='utf-8', xml_declaration=False
            )
            continue

        org_context = ET.parse(output_path).getroot()
        org_sources = {
            msg.find('source').text for msg in org_context.findall('message')
        }

        for msg_b in new_context.findall('message'):
            src = msg_b.find('source').text
            if src not in org_sources:
                if comment:
                    ET.SubElement(msg_b, 'extracomment').text = comment
                org_context.append(msg_b)
                org_sources.add(src)

        ET.ElementTree(org_context).write(
            output_path, encoding='utf-8', xml_declaration=False
        )

        with open(output_path, 'a', encoding='utf-8') as fp:
            fp.write('\n')


if __name__ == '__main__':
    main()
