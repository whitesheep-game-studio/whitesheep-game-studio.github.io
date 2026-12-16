"""Generate the three storefront QR codes per accounting app with qrcode==8.2."""
import hashlib
import json
from pathlib import Path
import sys

import qrcode
from qrcode.image.svg import SvgPathFillImage

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import ACCOUNTING_SUBJECTS, localized_store_urls, public_store_url

folder = ROOT / 'assets/cpa-cta'
folder.mkdir(exist_ok=True)
for app in json.loads((ROOT / 'apps.json').read_text('utf-8')):
    if app['slug'] not in ('pocket-cpa-cta', *ACCOUNTING_SUBJECTS):
        continue
    base = public_store_url(app['app_store_url'], 'ios')
    for url in (base, *localized_store_urls(app, 'ios', 'app_store_url', base).values()):
        code = qrcode.QRCode(border=4, error_correction=qrcode.constants.ERROR_CORRECT_M)
        code.add_data(url)
        code.make(fit=True)
        name = hashlib.sha256(url.encode()).hexdigest()[:16]
        code.make_image(image_factory=SvgPathFillImage).save(folder / f'{name}.svg')
