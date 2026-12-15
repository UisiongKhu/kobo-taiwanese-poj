import re
from datetime import date
import argparse
import os
import html
import shutil
from fontTools.ttLib import TTFont
import tarfile
from pathlib import Path
import subprocess
from dotenv import load_dotenv


load_dotenv()
CURRENT_DIR = Path(__file__).resolve().parent
KOBOROOT_DIR = CURRENT_DIR / 'KoboRoot'
# Use 'to' (2-letter Latin locale supported by Qt 5.15 QLocale) because Qt 5.15
# does not include 'nan' or 'tw' and silently falls back to C/English.
LOCALE_CODE = 'to'

FONT_WEIGHT_MAP = {
    'regular': '',
    'italic': 'Italic',
    'bold': 'Bold',
    'bold-italic': 'BoldItalic',
}

FONT_PANOSE_MAP = {
    'regular': {'weight': 5, 'letter_form': 2},
    'italic': {'weight': 5, 'letter_form': 3},
    'bold': {'weight': 7, 'letter_form': 2},
    'bold-italic': {'weight': 7, 'letter_form': 3},
}

FONTS = {
    'sans': {
        'Avenir Next': {
            # style: [font file name, font name, font style]
            'regular': ['Avenir', 'AvenirNext-Regular'],
            'italic': ['Avenir-Italic', 'AvenirNext-Italic'],
            'bold': ['Avenir-Bold', 'AvenirNext-Bold'],
            'bold-italic': ['Avenir-BoldItalic', 'AvenirNext-BoldItalic'],
        },
        'Rakuten Sans': {
            'regular': ['RakutenSansUIApp-Regular', 'RakutenSansUI', 'UI'],
            'italic': ['RakutenSansUIApp-Italic', 'RakutenSansUI_it', 'UI_it'],
            'bold': ['RakutenSansUIApp-Bold', 'RakutenSansUI_bold', 'UI_bold'],
            'bold-italic': [
                'RakutenSansUIApp-BoldItalic',
                'RakutenSansUI_bold_it',
                'UI_bold_it',
            ],
        },
    },
    'serif': {
        'Georgia': {
            'regular': ['georgia', 'Georgia'],
            'italic': ['georgiai', 'Georgia-Italic'],
            'bold': ['georgiab', 'Georgia-Bold'],
            'bold-italic': ['georgiaz', 'Georgia-BoldItalic'],
        },
        'Rakuten Serif': {
            'regular': ['RakutenSerifApp-Regular', 'RakutenSerif'],
            'italic': ['RakutenSerifApp-Italic', 'RakutenSerif_it'],
            'bold': ['RakutenSerifApp-Bold', 'RakutenSerif_bold'],
            'bold-italic': ['RakutenSerifApp-BoldItalic', 'RakutenSerif_bold_it'],
        },
    },
    'mono': {
        # Mono font must have the "Courier " prefix (optional if mono-*.ttf is present)
        'Courier': {
            'regular': ['Courier Mono-Regular', 'Courier Regular'],
            'italic': ['Courier Mono-Italic', 'Courier Italic'],
            'bold': ['Courier Mono-Bold', 'Courier Bold'],
            'bold-italic': ['Courier Mono-BoldItalic', 'Courier BoldItalic'],
        },
    },
}


def fix_font(font_path: Path, family_name: str, font_info: list, font_style: str):
    # Edit font metadata
    font = TTFont(font_path)
    name_table = font['name']

    for record in name_table.names:
        if record.nameID == 1:  # Font Family Name
            record.string = family_name
        elif record.nameID == 2:  # Style
            if len(font_info) >= 3:
                record.string = font_info[2]
            else:
                record.string = FONT_WEIGHT_MAP[font_style] or 'Regular'
        elif record.nameID == 4:  # Name for Humans
            record.string = (family_name + ' ' + FONT_WEIGHT_MAP[font_style]).strip()
        elif record.nameID == 6:  # PostScript Font Name
            record.string = font_info[1]

    # Check & fix PANOSE weight and letterForm
    panose = getattr(font.get('OS/2'), 'panose', None)
    if panose:
        expected_panose = FONT_PANOSE_MAP[font_style]
        if panose.bWeight != expected_panose['weight']:
            print(
                f'✅ [{family_name}-{font_style}] PANOSE.weight: {panose.bWeight} -> {expected_panose["weight"]}'
            )
            panose.bWeight = expected_panose['weight']

        if panose.bLetterForm != expected_panose['letter_form']:
            print(
                f'✅ [{family_name}-{font_style}] PANOSE.letterForm: {panose.bLetterForm} -> {expected_panose["letter_form"]}'
            )
            panose.bLetterForm = expected_panose['letter_form']

    font.save(font_path)


def copy_fonts(fonts_dir: str | None):
    FONTS_SOURCE_DIR = Path(fonts_dir) if fonts_dir else CURRENT_DIR / 'fonts'
    FONTS_ONBOARD_DIR = Path(KOBOROOT_DIR) / 'mnt' / 'onboard' / 'fonts'

    TAIGIPOJ_DIR = Path(KOBOROOT_DIR) / 'mnt' / 'onboard' / '.adds' / 'taigipoj'
    FONTS_TAIGIPOJ_DIR = TAIGIPOJ_DIR / 'fonts'

    # Generate font dirs
    os.makedirs(FONTS_ONBOARD_DIR, exist_ok=True)
    os.makedirs(FONTS_TAIGIPOJ_DIR, exist_ok=True)

    # Add install.txt trigger file
    with open(TAIGIPOJ_DIR / 'install.txt', 'w', encoding='utf-8') as fp:
        pass

    with open(FONTS_TAIGIPOJ_DIR / '_chu_i.txt', 'w', encoding='utf-8') as fp:
        fp.write(
            'Nā iáu-teh sú-iōng Kobo Tâi-gí (POJ), m̄-thang thâi-tiāu chit ê chu-liāu-gia̍p lāi-té ê tóng-àn!\n'
            'Do not delete files in this folder while using Kobo Taiwanese (POJ)!\n'
        )

    # Copy fonts
    for font_class, font_def in FONTS.items():
        for family_name, styles in font_def.items():
            for style, info in styles.items():
                source_path = FONTS_SOURCE_DIR / f'{font_class}-{style}.ttf'
                if not source_path.exists():
                    if font_class == 'mono':
                        continue
                    raise FileNotFoundError(f'Missing required font file: {source_path}')

                if font_class == 'mono':
                    output_path = FONTS_ONBOARD_DIR / f'{info[0]}.ttf'
                else:
                    output_path = FONTS_TAIGIPOJ_DIR / f'{info[0]}.ttf'

                shutil.copy(source_path, output_path)
                fix_font(output_path, family_name, info, style)

    print(f'- Copied POJ fonts from "{FONTS_SOURCE_DIR}" to {FONTS_TAIGIPOJ_DIR}')


def inject_about_page(source: str, version: str):
    # Find the index of "<p>© 2009-" string
    index = source.index('<source>&lt;p&gt;&amp;copy; 2009-%1')
    # Find the closest <translation> tag
    index = source.index('<translation>', index) + 13

    info = [
        '<p>',
        f'<b>Kobo Tâi-gí (Pe̍h-ōe-jī)</b> ∙ pán-pún {version}',
        '</p>',
    ]

    # Inject project's info
    info_str = html.escape(''.join(info), quote=False)
    source = source[:index] + info_str + source[index:]

    return source


def combine_translations(version: str):
    dir_path = Path(CURRENT_DIR) / 'translation' / 'contexts'

    # Use zh_TW in TS header so Qt lrelease applies single-plural (nplurals=1) rule,
    # matching Taiwanese grammar while outputting trans_nan.qm for Kobo ExtraLocales=nan.
    combined_text = '''<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE TS>
<TS version="2.1" language="zh_TW">
'''

    for fname in sorted(os.listdir(dir_path)):
        if not fname.endswith('.xml'):
            continue

        file_path = Path(dir_path) / fname
        with open(file_path, 'r', encoding='utf-8') as f:
            combined_text += f.read() + '\n'

    combined_text += '</TS>'

    # Add info into the About page
    combined_text = inject_about_page(combined_text, version)

    # Save .ts file
    ts_filename = f'trans_{LOCALE_CODE}.ts'
    output_path = Path(CURRENT_DIR) / ts_filename
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(combined_text)

    # Convert .ts to .qm
    qm_path = (
        Path(KOBOROOT_DIR)
        / 'usr'
        / 'local'
        / 'Kobo'
        / 'translations'
        / f'trans_{LOCALE_CODE}.qm'
    )
    os.makedirs(qm_path.parent, exist_ok=True)
    lrelease_path = os.environ.get('LRELEASE') or shutil.which('lrelease')
    if not lrelease_path:
        raise RuntimeError(
            'LRELEASE is not configured in .env and lrelease was not found on PATH.'
        )

    subprocess.run([lrelease_path, str(output_path), '-qm', str(qm_path)], check=True)

    # Delete temporary .ts file
    os.remove(output_path)

    print(f'- Generated {qm_path} successfully')


def generate_tgz(version: str, name: str | None):
    dist_path = Path(CURRENT_DIR) / 'dist'
    os.makedirs(dist_path, exist_ok=True)

    tgz_name = f'KoboRoot-{name}.tgz' if name else 'KoboRoot.tgz'

    # Extract compiled NickelHook plugin KoboRoot.tgz into KoboRoot/ if present
    base_tgz = CURRENT_DIR / 'KoboRoot.tgz'
    if base_tgz.is_file():
        print('✨ Merging NickelHook plugin from KoboRoot.tgz')
        with tarfile.open(base_tgz, 'r:gz') as tar:
            tar.extractall(path=KOBOROOT_DIR)

    # Create dist/KoboRoot.tgz with Unix-style forward-slash archive paths
    with tarfile.open(dist_path / tgz_name, 'w:gz') as tar:
        for pth in sorted(KOBOROOT_DIR.rglob('*')):
            rel = pth.relative_to(KOBOROOT_DIR).as_posix()
            if '.DS_Store' in rel:
                continue

            arcname = './' + rel
            print('  -', arcname)
            tarinfo = tar.gettarinfo(pth, arcname=arcname)
            # Ensure shell scripts in /root/ are executable on Kobo
            if rel.endswith('.sh'):
                tarinfo.mode = 0o755
            if pth.is_file():
                with open(pth, 'rb') as f:
                    tar.addfile(tarinfo, f)
            else:
                tar.addfile(tarinfo)

    # Create dist/VERSION.txt
    with open(dist_path / 'VERSION.txt', 'w', encoding='utf-8') as fp:
        fp.write(version)

    print(f'Successfully built dist/{tgz_name}!')


def main():
    parser = argparse.ArgumentParser(
        description='Build Kobo Taiwanese (Pe̍h-ōe-jī) language pack KoboRoot.tgz'
    )
    parser.add_argument('--build', type=str, default='dev', choices=['release', 'dev'])
    parser.add_argument('--version', type=str, help='Version in YYYYMMDD format')
    parser.add_argument('--fonts', type=str, help='Path to fonts dir')
    parser.add_argument('--name', type=str, help='Output as KoboRoot-{name}.tgz')
    parser.add_argument(
        '--include',
        type=str,
        default='all',
        choices=['all', 'fonts', 'translations'],
        help='Components to include in the build (default: all)',
    )
    args = parser.parse_args()

    build = args.build
    version = args.version or date.today().strftime('%Y%m%d')
    if not re.match(r'^\d{8}$', version):
        print('Error: --version must use YYYYMMDD format')
        return

    if build != 'release':
        version += '-' + build

    print(f'=== Version: {version} (include={args.include}) ===')

    if args.include in ('all', 'translations'):
        combine_translations(version)
    if args.include in ('all', 'fonts'):
        copy_fonts(args.fonts)
    generate_tgz(version, args.name)

    YELLOW = '\033[33m'
    GREEN = '\033[32m'
    RESET = '\033[0m'

    print(
        'Build succeeded:',
        f'{GREEN if build == "release" else YELLOW}{version}{RESET}',
    )


if __name__ == '__main__':
    main()
