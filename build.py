"""Build one shared developer website from an app registry and page fragments."""
from pathlib import Path
import json
import html
import base64
import hashlib
import re
import shutil
from urllib.parse import urlsplit, parse_qs, urlencode
from html.parser import HTMLParser

ROOT=Path(__file__).resolve().parent
OUT=ROOT/'docs'
ORIGIN='https://whitesheep-game-studio.github.io'
EMAIL='whitesheep0601@gmail.com'


AD_REMOVAL_NOTE = '보상형 광고를 직접 선택해 끝까지 보면 24시간 동안 배너를 숨기며, 종료 시각은 기기에만 저장합니다. App Store 버전에서는 선택 상품인 「광고 제거 (평생)」를 한 번 구매해 배너를 계속 숨길 수 있고 구매를 복원할 수 있습니다. 모든 기능은 구매 없이 이용할 수 있으며, 개발자 응원은 선택 사항입니다.'
AD_NOTES = {
    'study': ('1.1.0부터 학습 화면 하단에 Google AdMob 배너 광고를 표시합니다. 홈 화면에는 광고가 없습니다. 앱은 비개인화 광고를 요청하며 iOS에서는 광고 식별자 추적 권한을 요청하지 않습니다. Android에서는 Google이 광고 ID를 처리할 수 있습니다. 필요한 지역에서는 Google의 동의 안내가 표시될 수 있습니다.', '광고를 요청하고 표시할 때 Google은 IP 주소와 이를 통한 대략적인 위치, 기기 정보와 식별자, 광고 노출·클릭 같은 상호작용, 진단 정보를 처리할 수 있습니다. 스튜디오는 학습 기록을 광고 서비스에 보내지 않습니다. 광고가 표시되지 않아도 모든 학습 기능을 이용할 수 있습니다.', AD_REMOVAL_NOTE),
    'reading': ('1.1.0부터 읽기 화면 하단에 Google AdMob 배너 광고를 표시합니다. 앱은 비개인화 광고를 요청하며 iOS에서는 광고 식별자 추적 권한을 요청하지 않습니다. Android에서는 Google이 광고 ID를 처리할 수 있습니다. 필요한 지역에서는 Google의 동의 안내가 표시될 수 있습니다.', '광고를 요청하고 표시할 때 Google은 IP 주소와 이를 통한 대략적인 위치, 기기 정보와 식별자, 광고 노출·클릭 같은 상호작용, 진단 정보를 처리할 수 있습니다. 스튜디오는 앱에 저장한 기록을 광고 서비스에 보내지 않습니다. 광고가 표시되지 않아도 모든 기능을 이용할 수 있습니다.', AD_REMOVAL_NOTE),
    'planner': ('iOS 1.1.0부터 화면 하단에 Google AdMob 배너 광고를 표시합니다. 앱은 비개인화 광고를 요청하며 광고 식별자 추적 권한을 요청하지 않습니다. 필요한 지역에서는 Google의 동의 안내가 표시될 수 있습니다. Android 버전에는 광고가 없습니다.', '광고를 요청하고 표시할 때 Google은 IP 주소와 이를 통한 대략적인 위치, 기기 정보와 식별자, 광고 노출·클릭 같은 상호작용, 진단 정보를 처리할 수 있습니다. 스튜디오는 앱에 저장한 기록을 광고 서비스에 보내지 않습니다. 광고가 표시되지 않아도 모든 기능을 이용할 수 있습니다.', AD_REMOVAL_NOTE),
}


def escape(s):
    return html.escape(str(s),quote=True)


def asset_metadata(name):
    """Hash the bytes actually served, and invalidate stale browser caches."""
    digest=hashlib.sha384((OUT/name).read_bytes()).digest()
    return '/'+name+'?v='+digest.hex()[:16], 'sha384-'+base64.b64encode(digest).decode('ascii')


# Public accounts of the Japanese learning channels. Icons are inline so no external asset is requested.
SOCIAL_LINKS=(
    ('Instagram','https://www.instagram.com/kanjigyeol/',
     '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17.3" cy="6.7" r="1.35"/>'),
    ('Facebook','https://www.facebook.com/profile.php?id=61597261311621',
     '<path d="M12 2C6.48 2 2 6.48 2 12c0 4.99 3.66 9.13 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99C18.34 21.13 22 16.99 22 12c0-5.52-4.48-10-10-10z"/>'),
    ('Threads','https://www.threads.com/@kanjigyeol',
     '<path transform="scale(.125)" d="M141.537 88.988a66.667 66.667 0 0 0-2.518-1.143c-1.482-27.307-16.403-42.94-41.457-43.1h-.34c-14.986 0-27.449 6.396-35.12 18.036l13.779 9.452c5.73-8.695 14.724-10.548 21.348-10.548h.229c8.249.053 14.474 2.451 18.503 7.129 2.932 3.405 4.893 8.111 5.864 14.05-7.314-1.243-15.224-1.626-23.68-1.14-23.82 1.371-39.134 15.264-38.105 34.568.522 9.792 5.4 18.216 13.735 23.719 7.047 4.652 16.124 6.927 25.557 6.412 12.458-.683 22.231-5.436 29.049-14.127 5.178-6.6 8.453-15.153 9.899-25.93 5.937 3.583 10.337 8.298 12.767 13.966 4.132 9.635 4.373 25.468-8.546 38.376-11.319 11.308-24.925 16.2-45.488 16.351-22.809-.169-40.06-7.484-51.275-21.742C35.236 139.966 29.808 120.682 29.605 96c.203-24.682 5.63-43.966 16.133-57.317C56.954 24.425 74.204 17.11 97.013 16.94c22.975.17 40.526 7.52 52.171 21.847 5.71 7.026 10.015 15.86 12.853 26.162l16.147-4.308c-3.44-12.68-8.853-23.606-16.219-32.668C147.036 9.607 125.202.195 97.07 0h-.113C68.882.194 47.292 9.642 32.788 28.08 19.882 44.485 13.224 67.315 13.001 95.932L13 96v.067c.224 28.617 6.881 51.447 19.788 67.854C47.292 182.358 68.882 191.806 96.957 192h.113c24.96-.173 42.554-6.708 57.048-21.189 18.963-18.945 18.392-42.692 12.142-57.27-4.484-10.454-13.033-18.945-24.723-24.553ZM98.44 129.507c-10.44.588-21.286-4.098-21.82-14.135-.397-7.442 5.296-15.746 22.461-16.735 1.966-.114 3.895-.169 5.79-.169 6.235 0 12.068.606 17.371 1.765-1.978 24.702-13.58 28.713-23.802 29.274Z"/>'),
    ('X','https://x.com/kanjigyeol',
     '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>'),
    ('YouTube','https://www.youtube.com/@kanjigyeol',
     '<path fill-rule="evenodd" d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12z"/>'),
)


def social_links():
    items=''.join(f'<li><a href="{escape(url)}" rel="me noopener" aria-label="칸지결 {name}"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false">{icon}</svg></a></li>' for name,url,icon in SOCIAL_LINKS)
    return f'<ul class="social-links">{items}</ul>'


GLOBE='<svg class="language-globe" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><ellipse cx="12" cy="12" rx="4" ry="9"></ellipse><path d="M3 12h18"></path></svg>'
LANGUAGES=(('ko','한국어'),('en','English'),('ja','日本語'),('es','Español'),('hi','हिन्दी'),('zh-Hans','简体中文'),('zh-Hant','繁體中文'),('pt-BR','Português (Brasil)'))
TRANSLATED=tuple(code for code,_ in LANGUAGES if code!='ko')
NAV=(('/apps/#type=%EA%B2%8C%EC%9E%84','게임','games'),('/apps/#type=%ED%95%99%EC%8A%B5','학습 앱','study'),('/fox/','여우 모리 시리즈','fox'),('/support/','지원','support'))


def nav_links(route):
    """Main navigation with the current section marked for assistive technology and sighted users."""
    current={'fox':'fox','support':'support'}.get(route.split('/')[0])
    return ''.join(f'<a href="{href}"'+(' aria-current="page"' if key==current else '')+f'>{label}</a>' for href,label,key in NAV)


def brand():
    return '<a class="brand" href="/"><img src="/assets/studio.svg" alt="" width="32" height="32"><span translate="no">WhiteSheep <small>Game Studio</small></span></a>'


def language_picker():
    items=''.join(f'<button type="button" role="menuitemradio" aria-checked="{"true" if code=="ko" else "false"}" data-language="{code}" lang="{code}">{label}<span class="language-check">{"✓" if code=="ko" else ""}</span></button>' for code,label in LANGUAGES)
    return ('<div class="language-picker"><button class="language-trigger" id="language-trigger" type="button" disabled aria-haspopup="true" aria-expanded="false" aria-controls="language-menu">'
            f'{GLOBE}<span class="visually-hidden" data-i18n="lang.label">언어 변경</span><span class="current-language">한국어</span><span class="language-chevron" aria-hidden="true"></span></button>'
            f'<div class="language-menu" id="language-menu" role="menu" hidden>{items}</div></div>')


def write_page(route,title,body,landing=False,filename='index.html',noindex=False):
    dest=OUT/route;dest.mkdir(parents=True,exist_ok=True)
    canonical=ORIGIN+'/'+(route+'/' if route else '')+(filename if filename!='index.html' else '')
    css_url,css_integrity=asset_metadata('style.css')
    directory_url,directory_integrity=asset_metadata('directory.js')
    i18n_url,i18n_integrity=asset_metadata('i18n.js')
    description='WhiteSheep Game Studio의 게임과 앱, 업데이트와 지원 안내를 한곳에서 확인하세요.'
    footer_social=social_links() if route=='japanese' else ''
    nav=f'<nav class="global-nav" aria-label="주 메뉴">{nav_links(route)}</nav>'
    links='<a href="/apps/">게임과 앱</a><a href="/support/">문의</a><a href="/about/">스튜디오 소개</a>'
    extra='';body_class=''
    if landing:
        description,image,card=landing
        nav='';links='';body_class=' class="study-landing"'
        dimensions='<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' if card=='summary_large_image' else ''
        extra=f'<meta name="robots" content="noindex, follow"><meta property="og:description" content="{description}"><meta property="og:image" content="{ORIGIN}{image}">{dimensions}<meta name="twitter:card" content="{card}">'
    if noindex:
        extra+='<meta name="robots" content="noindex, follow">'
    doc=(f'<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark">'
         f'<title>{escape(title)} · WhiteSheep Game Studio</title><meta name="description" content="{description}"><meta property="og:title" content="{escape(title)} · WhiteSheep Game Studio">'
         f'<meta property="og:type" content="website"><meta property="og:url" content="{canonical}"><link rel="canonical" href="{canonical}"><link rel="icon" href="/assets/studio.svg">'
         f'<link rel="stylesheet" href="{css_url}" integrity="{css_integrity}">{extra}</head><body{body_class}><a class="skip" href="#main">본문 바로가기</a>'
         f'<header><div class="bar">{brand()}{nav}{language_picker()}</div></header><main id="main">{body}</main>'
         f'<footer><div class="bar"><div>WhiteSheep Game Studio<br>운영자 초록지붕이층집 · © 2026{footer_social}</div><div class="links">{links}<a href="/privacy/">웹사이트 개인정보 안내</a></div></div></footer>'
         f'<script src="{directory_url}" integrity="{directory_integrity}" defer></script><script src="{i18n_url}" integrity="{i18n_integrity}" defer></script></body></html>')
    (dest/filename).write_text(doc,encoding='utf-8',newline='\n')


JAPANESE_APPS=('kanjigyeol','jgrammar')
# Korean is the authored default (app_store_url / play_store_url in apps.json).
LOCALIZED_LANGUAGES=('ja','en')


def public_store_url(url,store):
    """Fail closed: landing CTAs may only target public, production listings."""
    parsed=urlsplit(url)
    if parsed.scheme!='https' or parsed.username or parsed.password or parsed.port or parsed.fragment:
        raise ValueError('Expected a public HTTPS store listing')
    if store=='ios':
        valid=parsed.netloc=='apps.apple.com' and re.fullmatch(r'/(?:[a-z]{2}/)?app/(?:[^/]+/)?id[0-9]+', parsed.path) and not parsed.query
    else:
        query=parse_qs(parsed.query,keep_blank_values=True)
        valid=parsed.netloc=='play.google.com' and parsed.path=='/store/apps/details' and set(query)=={'id'} and len(query['id'])==1 and re.fullmatch(r'[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+',query['id'][0])
    if not valid:
        raise ValueError('Private, testing or non-listing store URL is not allowed')
    return url


def localized_store_urls(app,store,key,url):
    """Store destination per selected language.

    App Store: only storefronts listed in apps.json, so a language never points at a
    country where the app is not on sale; the others keep the default listing.
    Google Play: one listing for every country, so only the page language changes.
    """
    if store=='android':
        return {language:f'{url}&hl={language}' for language in TRANSLATED}
    listed=app.get('localized_store_urls',{}).get(key,{})
    if set(listed)-set(LOCALIZED_LANGUAGES):
        raise ValueError('Unsupported store link language')
    return {language:public_store_url(listed.get(language,url),store) for language in LOCALIZED_LANGUAGES}


def qr_asset(url, folder='japanese'):
    """QR filenames bind the artwork to its exact destination."""
    name=f'assets/{folder}/{hashlib.sha256(url.encode()).hexdigest()[:16]}.svg'
    return '/'+name if (OUT/name).is_file() else ''


ACCOUNTING_SUBJECTS = {
    'ac': '재무회계 · 원가관리회계',
    'tax': '세무회계 · 세법 · 세법학',
    'claw': '회사법 · 상법총칙 · 상행위',
    'fi': 'CPA 재무관리 · 투자분석',
    'ec': '경제학 · 재정학 · 일반경영학',
    'audit': 'CPA 회계감사 · USCPA AUD',
}


STORE_ICONS={
    'iOS':'<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.21 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.32 1.66-3.41-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.62 1.1zM15.53 3.83c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.1 2.71-.69 3.55-1.7z"/></svg>',
    'Android':'<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.6 9.48l1.84-3.18a.4.4 0 0 0-.69-.4l-1.86 3.22a11.6 11.6 0 0 0-9.78 0L5.25 5.9a.4.4 0 0 0-.69.4L6.4 9.48C3.3 11.25 1.28 14.44 1 18h22c-.28-3.56-2.3-6.75-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg>',
}


def store_tiles(stores, label_id, labelled=True):
    """QR card over a black platform button; one link per store. Phones show the button only."""
    tiles=[]
    for platform,url,localized,code_url in stores:
        code=qr_asset(code_url,'go')
        if not code:
            raise ValueError(f'Missing QR artwork for {code_url}. Run swift scripts/generate-go-qr.swift')
        hrefs=''.join(f' data-href-{language}="{escape(target)}"' for language,target in {'ko':url,**localized}.items()) if localized else ''
        label='App Store에서 다운로드' if platform=='iOS' else 'Google Play에서 다운로드'
        spoken=f'<span class="visually-hidden">{label}</span>' if labelled else ''
        tiles.append(f'<a class="store-tile" data-store="{platform}" href="{escape(url)}"{hrefs} aria-describedby="{label_id}"><span class="store-qr"><img src="{code}" alt="" width="148" height="148"></span><span class="store-pill">{STORE_ICONS[platform]}<span translate="no">{platform}</span>{spoken}</span></a>')
    return f'<div class="store-tiles">{"".join(tiles)}</div>'


def app_stores(app,play_language=False):
    """(platform, link, links per language, QR destination) for each public listing."""
    stores=[]
    url=app.get('app_store_url')
    if url:
        public_store_url(url,'ios')
        listed=app.get('localized_store_urls',{}).get('app_store_url')
        localized=localized_store_urls(app,'ios','app_store_url',url) if listed else {}
        # The QR is opened on the phone, so it uses the address without a storefront.
        number=re.search(r'id([0-9]+)$',urlsplit(url).path).group(1)
        stores.append(('iOS',url,localized,f'https://apps.apple.com/app/id{number}'))
    url=app.get('play_store_url')
    if url:
        public_store_url(url,'android')
        stores.append(('Android',url,localized_store_urls(app,'android','play_store_url',url) if play_language else {},url))
    return stores


def app_store_tiles(app,label_id,play_language=False):
    stores=app_stores(app,play_language)
    return store_tiles(stores,label_id) if stores else ''


# Home shelves follow the series a visitor is likely to know.
FOX_GAMES=(
    ('memory-forest','순서대로 빛나는 반딧불을 기억하는 게임'),
    ('number-vault','단서를 모아 금고 번호를 푸는 퍼즐'),
    ('sock-pairs','빨래 속 양말 짝을 맞추는 게임'),
    ('tiny-train-station','선로를 바꿔 작은 기차를 보내는 퍼즐'),
)
TYPE_ORDER=('게임','학습','포켓 자격증','매일매일','라이프스타일')
PLATFORM_ORDER=('Android','iOS','Windows')
STATUS_ORDER=('출시','출시 예정')


def ordered_values(values,preferred):
    order={label:index for index,label in enumerate(preferred)}
    return sorted(set(values),key=lambda value:(order.get(value,len(order)),value))


def options(values):
    return ''.join(f'<option value="{escape(value)}">{escape(value)}</option>' for value in values)


def app_types(app):
    types=[app['category']]
    if app['slug'].startswith('pocket-'):
        types.append('포켓 자격증')
    if app['name'].startswith('매일매일'):
        types.append('매일매일')
    return types


def app_icon(app,size):
    return f'<img src="{escape(app["icon"])}" alt="" width="{size}" height="{size}" loading="lazy">'


def app_row(app,heading='h2',keywords=''):
    name,slug=escape(app['name']),app['slug']
    stores=app_stores(app)
    links=''
    for platform,url,localized,_ in stores:
        hrefs=''.join(f' data-href-{language}="{escape(target)}"' for language,target in {'ko':url,**localized}.items()) if localized else ''
        text='받기<span class="visually-hidden" translate="no"> App Store</span>' if len(stores)==1 and platform=='iOS' else '받기' if len(stores)==1 else f'<span translate="no">{platform}</span>'
        links+=f'<a class="get" data-store="{platform}" href="{escape(url)}"{hrefs} aria-describedby="name-{slug}">{text}</a>'
    get=f'<div class="gets">{links}</div>' if links else ''
    search=f' data-keywords="{escape(keywords)}"' if keywords else ''
    return (f'<article class="app" data-app data-slug="{slug}" data-types="{escape("|".join(app_types(app)))}" data-status="{escape(app["status"])}" data-platforms="{escape(" ".join(app["platforms"]))}"{search}>'
            f'<a class="app-main" href="/apps/{slug}/">{app_icon(app,56)}<div class="app-copy"><{heading} id="name-{slug}">{name}</{heading}><p>{escape(app["description"])}</p>'
            f'<span class="status">{escape(app.get("status_label",app["status"]))}</span></div></a>{get}</article>')


def shelf(title,filter_type,apps,count):
    link='/apps/#'+urlencode({'type':filter_type}) if filter_type else '/apps/'
    return (f'<section class="section"><div class="section-title"><h2>{title} <span class="count">{count}</span></h2><a href="{link}">모두 보기 →</a></div>'
            f'<div class="app-grid">{"".join(app_row(app,"h3") for app in apps)}</div></section>')


def home_page(apps):
    registry={app['slug']:app for app in apps}
    tiles=''.join(f'<li><a class="tile" href="/apps/{slug}/">{app_icon(registry[slug],64)}<strong>{escape(registry[slug]["name"])}</strong><span>{summary}</span></a></li>' for slug,summary in FOX_GAMES)
    japanese=[registry[slug] for slug in JAPANESE_APPS]
    def of(kind):
        found=[app for app in apps if kind in app_types(app)]
        # Downloadable titles lead each shelf.
        return sorted(found,key=lambda app:not app.get('app_store_url')),len(found)
    pocket,pocket_count=of('포켓 자격증')
    daily,daily_count=of('매일매일')
    fox={slug for slug,_ in FOX_GAMES}
    others=[app for app in apps if app['slug'] not in fox and app['slug'] not in JAPANESE_APPS and not {'포켓 자격증','매일매일'} & set(app_types(app))]
    others.sort(key=lambda app:not app.get('app_store_url'))
    return ('<div class="wrap"><section class="intro"><h1>게임과 배움을 하나씩 만듭니다</h1><p class="lead">WhiteSheep Game Studio의 게임과 학습 앱을 둘러보세요.</p>'
            '<p class="actions"><a class="button" href="/apps/">게임과 앱 찾기</a><a class="button tonal" href="/support/">지원</a></p></section>'
            f'<section class="section"><div class="section-title"><h2>여우 모리 게임 시리즈</h2><a href="/fox/">시리즈 보기 →</a></div><ul class="tiles">{tiles}</ul></section>'
            +shelf('일본어 학습','',japanese,len(japanese))
            +shelf('포켓 자격증','포켓 자격증',pocket[:6],pocket_count)
            +shelf('매일매일 시리즈','매일매일',daily[:6],daily_count)
            +shelf('게임과 생활','',others[:6],len(others))
            +'<section class="section"><div class="section-title"><h2>게임·앱 지원</h2><a href="/support/">스튜디오에 문의하기 →</a></div></section></div>')


def catalog_page(apps,keywords):
    platforms=ordered_values((platform for app in apps for platform in app['platforms']),PLATFORM_ORDER)
    statuses=ordered_values((app['status'] for app in apps),STATUS_ORDER)
    types=ordered_values((kind for app in apps for kind in app_types(app)),TYPE_ORDER)
    chips='<label class="chip"><input type="radio" name="app-type" value="" checked><span>전체</span></label>'+''.join(f'<label class="chip"><input type="radio" name="app-type" value="{escape(kind)}"><span>{escape(kind)}</span></label>' for kind in types)
    cards=''.join(app_row(app,keywords=keywords.get(app['slug'],'')) for app in apps)
    return f"""<div class="wrap"><section class="catalog-intro"><h1>게임과 앱</h1></section>
<div class="catalog" id="catalog">
  <div class="catalog-filters" id="catalog-filters" hidden>
    <label class="search"><span class="visually-hidden">이름·종류로 찾기</span><input id="app-search" type="search" placeholder="게임 또는 앱 이름" autocomplete="off"></label>
    <fieldset class="chips" id="app-type"><legend class="visually-hidden">분류</legend>{chips}</fieldset>
    <div class="filter-row">
      <label>안내된 플랫폼<select id="app-platform"><option value="">전체 플랫폼</option>{options(platforms)}</select></label>
      <label>상태<select id="app-status"><option value="">전체 상태</option>{options(statuses)}</select></label>
      <label id="catalog-sort">정렬<select id="app-sort"><option value="">기본순</option><option value="name">이름순</option></select></label>
      <button class="button tonal" id="app-reset" type="button">초기화</button>
    </div>
  </div>
  <p class="meta" id="app-count" role="status" tabindex="-1">전체 {len(apps)}개</p>
  <div class="app-grid" id="app-list">{cards}</div>
  <p id="no-results" class="empty" hidden>조건에 맞는 게임이나 앱이 없습니다. 검색어나 필터를 바꿔 주세요.</p>
  <div class="catalog-pagination" id="catalog-pagination" aria-label="카탈로그 페이지 이동" role="group" hidden>
    <button class="button tonal" id="app-previous" type="button">이전</button>
    <p id="app-page"></p>
    <button class="button tonal" id="app-next" type="button">다음</button>
  </div>
</div></div>"""


def fox_stores(app):
    """Storefront-neutral links, so each visitor lands in their own App Store."""
    return [(platform,code_url,{},code_url) for platform,_,_,code_url in app_stores(app)]


def fox_page(apps):
    """Series page inside the site; the eight-language banner target is /go/fox/."""
    registry={app['slug']:app for app in apps}
    cards=''.join(f'<li class="set">{app_icon(registry[slug],64)}<h2 id="fox-{slug}">{escape(registry[slug]["name"])}</h2><p>{summary}</p>{store_tiles(fox_stores(registry[slug]),f"fox-{slug}")}<a href="/apps/{slug}/support/" aria-describedby="fox-{slug}">지원</a></li>' for slug,summary in FOX_GAMES)
    body=('<div class="wrap"><section class="landing-intro"><p class="eyebrow">WhiteSheep · Mori</p><h1>여우 모리 게임 시리즈</h1>'
          '<p class="lead">여우 모리와 함께하는 작은 게임 100개를 목표로, 하나씩 만들고 있습니다.</p></section>'
          f'<ul class="sets fox-sets">{cards}</ul><p class="hint">지금 받을 수 있는 게임만 표시합니다. 한국·일본·미국 App Store에서 받을 수 있습니다.</p></div>')
    write_page('fox','여우 모리 게임 시리즈',body)


def japanese_page(apps):
    registry={app['slug']:app for app in apps}
    cards=''.join(f'<li class="set" data-japanese-app="{slug}">{app_icon(registry[slug],64)}<h2 id="jp-{slug}">{escape(registry[slug]["name"])}</h2><p>{escape(registry[slug]["description"])}</p>{app_store_tiles(registry[slug],f"jp-{slug}",play_language=True)}</li>' for slug in JAPANESE_APPS)
    body=('<div class="wrap"><section class="landing-intro"><p class="eyebrow">WhiteSheep · Japanese</p><h1>일상을 채우는 작은 배움</h1><p class="lead">매일 한 장씩, 일본어에 가까워지는 시간.</p></section>'
          f'<ul class="sets">{cards}</ul><p class="hint">휴대폰에서는 버튼을 누르고, PC에서는 QR을 스캔하세요.</p></div>')
    write_page('japanese','칸지결·문법결 다운로드',body,landing=('매일 한 장씩, 일본어에 가까워지는 시간.', '/assets/japanese/share.png', 'summary_large_image'))


def accounting_page(apps):
    registry={app['slug']:app for app in apps}

    def card(slug,summary,heading):
        app=registry[slug]
        name='포켓 CPA · CTA' if slug=='pocket-cpa-cta' else app['name']
        return (f'<li class="set" id="{slug}">{app_icon(app,56)}<{heading} id="{slug}-title">{escape(name)}</{heading}><p>{summary}</p>'
                f'{app_store_tiles(app,f"{slug}-title")}</li>')

    description='포켓으로 시험을 준비하고, 매일매일 시리즈로 필요한 과목을 복습하세요.'
    pocket=card('pocket-cpa-cta','한국 공인회계사·세무사 시험 학습','h2')
    subjects=''.join(card(slug,summary,'h3') for slug,summary in ACCOUNTING_SUBJECTS.items())
    body=('<div class="wrap exam"><section class="landing-intro"><p class="eyebrow">WhiteSheep · CPA &amp; CTA</p>'
          f'<h1>회계사·세무사 시험 준비</h1><p class="lead">{description}</p></section><ul class="sets featured">{pocket}</ul>'
          f'<section class="section"><h2>과목별로 복습하기</h2><ul class="sets subjects">{subjects}</ul></section>'
          '<p class="hint">휴대폰에서는 버튼을 누르고, PC에서는 QR을 스캔하세요.</p></div>')
    write_page('cpa-cta','포켓 CPA · CTA와 매일매일 시리즈',body,
               landing=(description,registry['pocket-cpa-cta']['icon'],'summary'))


PARTS=(('index','','소개',''),('support','support/','지원',' · 지원'),('privacy','privacy/','개인정보',' · 개인정보 안내'),('sources','sources/','출처·이용 조건',' · 출처·이용 조건'),('terms','terms/','이용약관',' · 서비스 이용약관'))


def plain(fragment):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>',' ',fragment)).split())


def table_of_contents(content):
    """Long documents get the WSDS table of contents."""
    titles=[]
    def mark(match):
        titles.append(plain(match.group(2)))
        return f'<h2 id="section-{len(titles)}"{match.group(1)}>{match.group(2)}</h2>'
    marked=re.sub(r'<h2((?:\s+class="[^"]*")?)>(.*?)</h2>',mark,content,flags=re.S)
    if len(titles)<5:
        return content,''
    items=''.join(f'<li><a href="#section-{i}">{escape(t)}</a></li>' for i,t in enumerate(titles,1))
    return marked,f'<nav class="toc" aria-label="목차"><p>목차</p><ol>{items}</ol></nav>'


def app_page(app,part,content,draft,parts=PARTS):
    slug=app['slug']
    released=bool(app.get('app_store_url') or app.get('play_store_url'))
    content=content.replace('<!-- app-store -->','')
    if not draft:
        # The header shows the stage recorded in apps.json, so fragments cannot go stale.
        content=re.sub(r'<(p|span) class="status">[^<]*</\1>','',content)
        content=content.replace('<p class="eyebrow">출시 예정</p>','')
    stage=''
    if not draft:
        stage=f'<span class="status{" live" if released else ""}">{escape(app.get("status_label",app["status"]))}</span>'
    tag='p'
    if part=='index':
        match=re.search(r'<h1[^>]*>(.*?)</h1>',content,flags=re.S)
        if match and plain(match.group(1))==app['name']:
            content=content[:match.start()]+content[match.end():]
            tag='h1'
    icon=app_icon(app,88) if app.get('icon') else ''
    crumbs=f'<nav class="breadcrumb" aria-label="현재 위치"><a href="/apps/">게임과 앱</a><span aria-hidden="true">›</span><a href="/apps/{slug}/">{escape(app["name"])}</a></nav>'
    tabs=''.join(f'<a href="/apps/{slug}/{path}"'+(' aria-current="page"' if key==part else '')+f'>{label}</a>' for key,path,label,_ in parts)
    tiles=app_store_tiles(app,'app-title') if released and not draft else ''
    header=(f'<div class="app-head{" compact" if part!="index" else ""}">{icon}<div>{stage}<{tag} class="app-title" id="app-title">{escape(app["name"])}</{tag}>'
            f'<p>{escape(app.get("description",""))}</p></div>{tiles}</div>')
    toc=''
    if part in ('privacy','terms','sources'):
        content,toc=table_of_contents(content)
        content='<p class="legal-notice" data-i18n="legal.original" hidden></p>'+content
    body=f'<div class="page{" with-toc" if toc else ""}">{toc}<div class="page-body">{content}</div></div>'
    return f'<div class="wrap">{crumbs}{header}<nav class="local-nav" aria-label="앱 메뉴">{tabs}</nav>{body}</div>'


def help_body(content,legal):
    notice='<p class="legal-notice" data-i18n="legal.original" hidden></p>' if legal else ''
    return f'<div class="wrap">{notice}{content}</div>'


def app_help_pages(registry):
    """Publish the support, privacy and source pages generated from content/app-help.json.

    An app that is also in apps.json gets its introduction at /apps/<slug>/ and the shared app header.
    """
    help_apps = json.loads((ROOT / 'content/app-help.json').read_text(encoding='utf-8'))
    slugs = [app['slug'] for app in help_apps]
    if (len(set(slugs)) != len(slugs)
            or any(not re.fullmatch(r'[a-z][a-z0-9-]*', slug) for slug in slugs)):
        raise ValueError('App help slugs must be unique and separate from the app catalog')

    routes = []
    contact = f'<p class="contact"><a href="mailto:{EMAIL}">{EMAIL}</a></p>'
    for app in help_apps:
        name, slug = escape(app['name']), app['slug']
        scope = escape(app['scope'])
        updated = escape(app.get('updated', '2026년 12월 5일'))
        root = f'apps/{slug}'
        listed = registry.get(app['slug'])
        local_data = {
            'study': '학습 진도와 풀이 기록, 북마크, 마지막 학습 위치, 표시 언어와 화면 설정은 해당 기능을 사용할 때 기기에 저장됩니다. 이 앱은 스튜디오 계정 없이 이용하며 스튜디오는 기기의 학습 기록을 원격으로 조회하거나 복구할 수 없습니다.',
            'reading': '읽기 위치와 계획, 완료 기록, 북마크, 사용자가 작성한 묵상·기도 메모, 표시 설정은 기기에 저장됩니다. 이 앱은 스튜디오 계정 없이 이용하며 스튜디오는 기기의 독서 기록이나 메모를 원격으로 조회하거나 복구할 수 없습니다. 문의 메일에 개인 메모를 보내지 마세요.',
            'planner': '일정, 할 일, 프로젝트, 가계부와 근태 기록, 알림 설정, 표시 언어와 화면 설정은 기기에 저장됩니다. iPhone의 미리 알림과 연동하면 사용자가 허용한 범위에서 기기의 미리 알림을 읽고 씁니다. 장소를 지도 앱으로 열면 입력한 장소 이름이나 주소가 해당 지도 앱으로 전달됩니다. 이 앱은 스튜디오 계정 없이 이용하며 스튜디오는 기기의 기록을 원격으로 조회하거나 복구할 수 없습니다. 문의 메일에 개인 일정이나 금액 기록을 보내지 마세요.',
        }[app['profile']]
        # Apps with an optional sign-in name the first version that offers it.
        login_notice = ''
        if app.get('login'):
            login_notice = (ROOT / 'content/login-notice.html').read_text(encoding='utf-8').replace('{version}', escape(app['login']))
            local_data = local_data.replace('이 앱은 스튜디오 계정 없이 이용하며', '로그인하지 않아도 모든 기능을 이용할 수 있으며')
        # Paragraphs shown from 1.1.0, when the apps started to carry ads.
        ads_note = '</p>\n<p>'.join(AD_NOTES[app['ads']]) if app.get('ads') else ('현재 출시 준비 구성에서는 앱 광고를 표시하지 않습니다. 유료 기능은 없으며, 앱 안의 개발자 응원은 선택 사항입니다.' if app.get('tips') else '현재 출시 준비 구성에서는 앱 광고를 표시하지 않습니다. 초기 설정에서는 유료 기능과 개발자 응원 상품이 활성화되어 있지 않습니다.')
        store_purchases = '<p>앱은 시작하거나 다시 열 때 스토어 결제 상태를 확인할 수 있습니다. 스토어에 개발자 응원 상품이 제공되는 버전에서는 상품과 거래 상태를 스토어에서 받아 처리하고 응원 기록을 기기에 저장합니다. 결제수단과 스토어 계정은 Apple 또는 Google이 처리하며, 앱은 카드번호를 받지 않습니다.</p>' if app.get('tips') else ''
        # Live on the App Store but not in the catalog yet: released label and badge.
        stage = 'iOS 출시' if app.get('app_store_url') else '출시 예정'
        # A listed app already shows the stage and the store buttons in its header.
        eyebrow = '' if listed else f'<p class="eyebrow">{stage}</p>\n'
        tiles = '' if listed else app_store_tiles(app,'help-title')
        support = f'''<article class="doc">
{eyebrow}<h1 id="help-title"><span>{name}</span> <span>지원</span></h1>
<p class="lead">{scope}</p>
{tiles}
<h2>문의·오류 제보·개인정보 관련 요청</h2>
{contact}
<h2>문의할 때 알려 주세요</h2>
<p>앱 버전과 기기·운영체제, 문제가 생기는 순서를 알려 주세요. 내용 오류라면 과목·단원 또는 읽고 있던 부분도 적어 주세요. 화면을 첨부할 때는 이름이나 개인 기록을 가려 주세요.</p>
<p><a href="/{root}/privacy/">개인정보처리방침</a></p>
</article>'''
        sources_fragment = ROOT / 'content' / slug / 'sources.html'
        if sources_fragment.is_file():
            sources = sources_fragment.read_text(encoding='utf-8')
        else:
            # Placeholder until the app's verified source list is written.
            sources = f'''<article class="doc">
<p class="eyebrow">출시 예정</p>
<h1><span>{name}</span> <span>출처·이용 조건</span></h1>
<p class="lead">앱에서 사용하는 자료와 콘텐츠의 출처와 이용 조건을 정리하고 있습니다.</p>
<p>확인한 출처 목록과 이용 조건은 준비되는 대로 이 페이지에 공개합니다. 출처나 내용에 관한 문의는 아래 이메일로 보내 주세요.</p>
{contact}
<p><a href="/{root}/support/">지원</a></p>
<p><a href="/{root}/privacy/">개인정보처리방침</a></p>
</article>'''
        source_link = f'<p><a href="/{root}/sources/">출처·이용 조건</a></p>'
        support = support.replace('</article>', source_link + '</article>')
        privacy = f'''<article class="doc">
{eyebrow}<h1><span>{name}</span> <span>개인정보처리방침</span></h1>
<p class="lead">앱과 문의의 개인정보 처리 안내</p>
<p class="meta">최종 갱신 {updated}</p>
<h2>운영자와 적용 범위</h2>
<p>초록지붕이층집(WhiteSheep Game Studio)이 운영합니다. 이 안내는 앱과 문의에 적용됩니다. 앱의 처리 방식이 달라지면 이 페이지를 갱신합니다.</p>
<h2>기기에 저장하는 정보</h2>
<p>{local_data}</p>
<p>이 기록은 기기의 앱 데이터에서 지울 수 있습니다. 기기 백업·복원 설정에 따라 앱을 다시 설치할 때 이전 기록이 복원될 수 있습니다.</p>
{login_notice}<h2>광고와 스토어 결제</h2>
<p>{ads_note}</p>
{store_purchases}
<h2>문의 정보와 보유 기간</h2>
<p>이메일로 문의하면 회신 주소, 제목·본문과 선택적으로 첨부한 자료를 오류 확인과 답변에 사용합니다. 일반 Gmail로 처리하며, 문의가 끝난 뒤 90일 이내 삭제합니다. 법령상 보존이나 분쟁 대응이 필요할 경우에는 근거와 보유 기간을 별도로 확인합니다. 비밀번호, 인증번호, 민감한 기록은 보내지 마세요.</p>
<h2>웹사이트에 접속할 때</h2>
<p>GitHub Pages에서 이 페이지를 제공합니다. GitHub는 제공과 보안을 위해 접속 관련 정보를 처리할 수 있습니다. 이 사이트는 문의 폼과 분석 스크립트를 사용하지 않으며, 선택한 언어를 브라우저에 저장합니다.</p>
<p>이메일과 호스팅 서비스는 미국을 포함한 여러 국가에서 정보를 처리할 수 있습니다. 각 서비스의 개인정보 안내를 확인할 수 있습니다.</p>
<ul>
<li><a href="https://policies.google.com/privacy">Google 개인정보처리방침</a></li>
<li><a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub 개인정보처리방침</a></li>
</ul>
<h2>열람·정정·삭제 요청</h2>
<p>운영자가 보유한 문의 정보의 열람·정정·삭제·처리 정지는 아래 이메일로 요청할 수 있습니다.</p>
{contact}
<p><a href="/{root}/support/">지원</a></p>
</article>'''
        if listed:
            intro = (ROOT / 'content' / slug / 'index.html').read_text(encoding='utf-8')
            parts = tuple(part for part in PARTS if part[0] != 'terms')
            pages = {'index': intro, 'support': support, 'privacy': privacy, 'sources': sources}
            for part, path, _, suffix in parts:
                route = f'{root}/{path}'.rstrip('/')
                write_page(route, listed['name'] + suffix, app_page(listed, part, pages[part], False, parts))
                routes.append(route)
            continue
        # The app root (/apps/<slug>/) shows the support page so store links never 404.
        for part, label, content in (
            ('sources', '출처·이용 조건', sources), ('', '지원', support), ('support', '지원', support), ('privacy', '개인정보 안내', privacy)
        ):
            route = f'{root}/{part}' if part else root
            title = f"{app['name']} · {label}"
            write_page(route, title, help_body(content, part in ('privacy', 'sources')))
            routes.append(route)
    return routes


GO_APPS={
    'kanjigyeol':('6832132208','com.whitesheep0601.kanji'),
    'jgrammar':('6833926694','com.whitesheep0601.jgrammar'),
}


def go_data():
    return json.loads((ROOT/'content'/'go'/'pages.json').read_text(encoding='utf-8'))


def go_pages():
    """Targets of the in-game house banner in eight languages.

    /go/<page>/<language>/ for single pages, /japanese/<language>/ for the Japanese set page.
    """
    data=go_data()
    ui,languages=data['ui'],data['languages']
    css_url,css_integrity=asset_metadata('style.css')
    routes=[]
    for name,page in data['pages'].items():
        is_set='sets' in page
        base=name if is_set else f'go/{name}'
        alternates=''.join(f'<link rel="alternate" hreflang="{code}" href="{ORIGIN}/{base}/{code}/">' for code in languages)
        alternates+=f'<link rel="alternate" hreflang="x-default" href="{ORIGIN}/{base}/">'
        # /japanese/ itself is the existing set page; only single pages get an English copy at their root.
        targets=[] if is_set else [('en',base)]
        for code,route in targets+[(code,f'{base}/{code}') for code in languages]:
            text=lambda item:escape(item[code])
            menu=''.join(f'<a href="/{base}/{other}/" hreflang="{other}" lang="{other}"'+(' aria-current="page"' if other==code else '')+f'>{escape(label)}<span class="language-check">{"✓" if other==code else ""}</span></a>' for other,label in languages.items())
            picker=(f'<details class="language-picker"><summary class="language-trigger">{GLOBE}<span class="current-language">{escape(languages[code])}</span>'
                    f'<span class="language-chevron" aria-hidden="true"></span></summary><nav class="language-menu" aria-label="{text(ui["switch"])}">{menu}</nav></details>')
            icon=legal=''
            if 'apps' in page:
                items=[]
                for slug,app_id,subject in page['apps']:
                    image=f'<img src="/assets/{slug}/icon.png" alt="" width="56" height="56">' if (ROOT/'assets'/slug/'icon.png').is_file() else ''
                    items.append(f'<li class="go-app">{image}<h2 id="app-{slug}">{escape(subject[code])}</h2>'+store_tiles([('iOS',f'https://apps.apple.com/app/id{app_id}',{},f'https://apps.apple.com/app/id{app_id}')],f'app-{slug}',labelled=False)+'</li>')
                body=f'<ul class="go-grid">{"".join(items)}</ul>'
            else:
                blocks=[];links=[]
                for slug,item in (page['sets'] if is_set else {name:page}).items():
                    app_id,package=GO_APPS[slug]
                    stores=[(platform,url,{},url) for platform,url in (('iOS',f'https://apps.apple.com/app/id{app_id}'),('Android',f'https://play.google.com/store/apps/details?id={package}'))]
                    image=f'<img src="/assets/{slug}/icon.svg" alt="" width="72" height="72">'
                    prefix=f'{text(item["title"])} · ' if is_set else ''
                    links.append(f'<a href="/apps/{slug}/support/">{prefix}{text(ui["support"])}</a><a href="/apps/{slug}/privacy/">{prefix}{text(ui["privacy"])}</a>')
                    if is_set:
                        blocks.append(f'<section class="go-set">{image}<h2 id="app-{slug}">{text(item["title"])}</h2><p>{text(item["lead"])}</p>{store_tiles(stores,f"app-{slug}",labelled=False)}<p class="meta">{text(item["note"])}</p></section>')
                    else:
                        icon=image
                        blocks.append(store_tiles(stores,'go-title',labelled=False))
                body=f'<div class="go-sets">{"".join(blocks)}</div>' if is_set else blocks[0]
                legal=''.join(links)
            canonical=f'{ORIGIN}/{base}/{code}/'
            robots='<meta name="robots" content="noindex, follow">' if is_set else ''
            doc=(f'<!doctype html><html lang="{code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
                 f'<meta name="color-scheme" content="light dark"><title>{text(page["title"])} · WhiteSheep Game Studio</title>'
                 f'<meta name="description" content="{text(page["lead"])}">{robots}<link rel="canonical" href="{canonical}">{alternates}'
                 f'<link rel="icon" href="/assets/studio.svg"><link rel="stylesheet" href="{css_url}" integrity="{css_integrity}"></head>'
                 f'<body><a class="skip" href="#main">{text(ui["skip"])}</a>'
                 f'<header><div class="bar">{brand()}{picker}</div></header>'
                 f'<main id="main"><div class="wrap go">{icon}<h1 id="go-title">{text(page["title"])}</h1><p class="lead">{text(page["lead"])}</p>{body}'
                 f'<p>{text(page["note"])}</p><p class="meta">{text(page.get("availability",ui["availability"]))}</p></div></main>'
                 f'<footer><div class="bar"><div>WhiteSheep Game Studio · © 2026</div><div class="links">{legal}<a href="mailto:{EMAIL}">{EMAIL}</a></div></div></footer></body></html>')
            dest=OUT/route;dest.mkdir(parents=True,exist_ok=True)
            (dest/'index.html').write_text(doc,encoding='utf-8',newline='\n')
            if not is_set:
                routes.append(route)
    return routes


HANGUL=re.compile('[가-힣]')
SKIP_TAGS=('script','style','svg')
VOID=('area','base','br','col','embed','hr','img','input','link','meta','source','track','wbr')


class PageText(HTMLParser):
    """Collect the strings i18n.js translates: text nodes, labels, title and share metadata."""
    def __init__(self):
        super().__init__();self.strings=[];self.stack=[];self.buffer=''

    def flush(self):
        value=self.buffer.strip();self.buffer=''
        if value and HANGUL.search(value):
            self.strings.append(value)

    def handle_starttag(self,tag,attrs):
        self.flush();a=dict(attrs)
        skip=(self.stack and self.stack[-1][1]) or tag in SKIP_TAGS or 'data-i18n' in a or 'language-picker' in (a.get('class') or '') or a.get('translate')=='no'
        for name in ('placeholder','aria-label','alt'):
            if a.get(name) and HANGUL.search(a[name]):
                self.strings.append(a[name])
        if tag=='meta' and (a.get('name')=='description' or a.get('property') in ('og:title','og:description')):
            if a.get('content') and HANGUL.search(a['content']):
                self.strings.append(a['content'])
        if tag not in VOID:
            self.stack.append((tag,skip))

    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self,tag):
        self.flush()
        for index in range(len(self.stack)-1,-1,-1):
            if self.stack[index][0]==tag:
                del self.stack[index:];return

    def handle_data(self,data):
        if not (self.stack and self.stack[-1][1]):
            self.buffer+=data


def translated_pages():
    """Every built page except the ones authored once per language."""
    for path in sorted(OUT.rglob('*.html')):
        route=path.relative_to(OUT).as_posix()
        if route.startswith('go/') or re.match(r'japanese/[^/]+/',route) or route.startswith('google'):
            continue
        yield route,path


def load_locales():
    locales={}
    for code in TRANSLATED:
        path=ROOT/'locales'/(code+'.json')
        locales[code]=json.loads(path.read_text(encoding='utf-8')) if path.is_file() else {}
    return locales


def write_dictionaries(locales):
    """One small dictionary per page and language; a visitor downloads only what is on screen."""
    shutil.rmtree(OUT/'i18n',ignore_errors=True)
    for code in TRANSLATED:
        (OUT/'i18n'/code).mkdir(parents=True)
    sources={};missing={code:set() for code in TRANSLATED}
    for route,path in translated_pages():
        doc=path.read_text(encoding='utf-8')
        parser=PageText();parser.feed(doc);parser.flush()
        strings=list(dict.fromkeys(parser.strings))
        for value in strings:
            sources[value]=None
        tables={}
        for code in TRANSLATED:
            tables[code]={value:locales[code][value] for value in strings if value in locales[code]}
            missing[code].update(value for value in strings if value not in locales[code])
        digest=hashlib.sha256(json.dumps(tables,ensure_ascii=False,sort_keys=True).encode()).hexdigest()[:16]
        for code,table in tables.items():
            (OUT/'i18n'/code/(digest+'.json')).write_text(json.dumps(table,ensure_ascii=False,separators=(',',':')),encoding='utf-8',newline='\n')
        path.write_text(doc.replace('</head>',f'<meta name="whitesheep-dictionary" content="{digest}"></head>',1),encoding='utf-8',newline='\n')
    cache=ROOT/'.ci';cache.mkdir(exist_ok=True)
    (cache/'i18n-strings.json').write_text(json.dumps(list(sources),ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
    return {code:len(values) for code,values in missing.items()}


def main():
    apps=json.loads((ROOT/'apps.json').read_text(encoding='utf-8'))
    # Pre-release skeletons: built at stable URLs but kept out of the home page,
    # catalog and sitemap until they are completed and moved into apps.json.
    drafts=json.loads((ROOT/'drafts.json').read_text(encoding='utf-8')) if (ROOT/'drafts.json').is_file() else []
    slugs=[a['slug'] for a in apps]
    all_slugs=slugs+[d['slug'] for d in drafts]
    if len(set(all_slugs))!=len(all_slugs) or any(not re.fullmatch(r'[a-z][a-z0-9-]*',s) for s in all_slugs):
        raise ValueError('App slugs must be unique stable ASCII identifiers')
    OUT.mkdir(exist_ok=True)
    shutil.copyfile(ROOT/'app-ads.txt',OUT/'app-ads.txt')
    shutil.copytree(ROOT/'assets',OUT/'assets',dirs_exist_ok=True)
    css=(ROOT/'style.css').read_text(encoding='utf-8')
    (OUT/'style.css').write_text(css,encoding='utf-8',newline='\n')
    (OUT/'directory.js').write_text((ROOT/'directory.js').read_text(encoding='utf-8'),encoding='utf-8',newline='\n')
    (OUT/'i18n.js').write_text((ROOT/'i18n.js').read_text(encoding='utf-8'),encoding='utf-8',newline='\n')
    locales=load_locales()
    # Search matches a title in any language, whichever dictionary the visitor has loaded.
    keywords={app['slug']:' '.join(dict.fromkeys(locales[code][app[field]] for code in TRANSLATED for field in ('name','description') if app[field] in locales[code])) for app in apps}
    write_page('', '게임과 앱을 만나는 곳',home_page(apps))
    write_page('apps','게임과 앱',catalog_page(apps,keywords))
    about='''<div class="wrap"><article class="doc"><p class="eyebrow">About</p><h1>WhiteSheep<br>Game Studio.</h1><p class="lead">게임과 앱을 만드는 초록지붕이층집의 개발자 브랜드입니다.</p><h2>작은 경험을 차곡차곡</h2><p>놀이와 배움의 작은 경험을 만듭니다. 이곳은 스튜디오의 모든 게임과 앱을 소개하고, 지원과 개인정보 안내를 함께 제공하는 공식 개발자 홈페이지입니다.</p><h2>운영 정보</h2><p>개발자 브랜드: WhiteSheep Game Studio<br>운영자: 초록지붕이층집<br>문의: <a href="mailto:whitesheep0601@gmail.com">whitesheep0601@gmail.com</a></p><p>작품별 개발·출시 상태와 플랫폼은 <a href="/apps/">게임과 앱 목록</a>에서 확인하실 수 있습니다.</p></article></div>'''
    write_page('about','스튜디오 소개',about)
    support='''<div class="wrap"><article class="doc"><p class="eyebrow">Studio support</p><h1>어떤 도움이<br>필요하신가요?</h1><p class="lead">게임·앱 이용 문의, 오류 제보, 개인정보 관련 요청을 이메일로 보내주세요.</p><p class="contact"><a href="mailto:whitesheep0601@gmail.com">whitesheep0601@gmail.com</a></p><h2>문의에 함께 적어 주세요</h2><ul><li>게임·앱 이름과 버전</li><li>사용 중인 기기와 운영체제</li><li>문제가 생기는 순서와 예상한 동작</li><li>필요한 경우 개인 정보를 가린 화면</li></ul><p>비밀번호·인증번호·결제 정보 등 민감한 정보는 보내지 마세요. 응답 시간을 확정해서 보장하지 않습니다.</p><h2>앱별 도움말과 개인정보</h2><p>기기 저장·삭제·광고 등은 앱마다 다를 수 있습니다. 해당 앱의 지원·개인정보 안내를 먼저 확인해 주세요.</p><p><a class="button" href="/apps/">게임과 앱 살펴보기 ↗</a></p><h2>문의 정보 보유 기준</h2><p>담당자: 초록지붕이층집 운영자. 문의 메일·첨부·관리 가능한 복사본과 휴지통은 처리 종료 후 90일 이내 삭제합니다. 법령상 보존이나 분쟁 대응 등 예외가 필요하면 근거와 기간을 별도로 확인합니다.</p></article></div>'''
    write_page('support','공통 문의·지원',support)
    privacy='''<div class="wrap"><p class="legal-notice" data-i18n="legal.original" hidden></p><article class="doc"><p class="eyebrow">Website privacy</p><h1>웹사이트 개인정보 안내</h1><p class="meta">2026년 12월 26일 · 개발자 홈페이지 기준</p><h2>운영자와 문의</h2><p>운영자·문의 담당자: 초록지붕이층집 운영자<br>개발자 브랜드: WhiteSheep Game Studio<br>이메일: <a href="mailto:whitesheep0601@gmail.com">whitesheep0601@gmail.com</a></p><h2>이 웹사이트에서 처리하는 정보</h2><p>공개된 게임·앱 정보와 지원 안내를 제공하는 정적 홈페이지입니다. 자체 회원가입·문의 입력폼·분석 스크립트·광고·외부 웹폰트를 넣지 않았습니다. 검색·필터는 브라우저 안에서 동작하며 검색어를 별도로 운영자 서버에 보내거나 저장하지 않습니다.</p><p>GitHub Pages 호스팅은 사이트 제공·보안 등을 위해 IP 주소 등 접속 관련 기술 정보를 처리할 수 있습니다. <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub 개인정보처리방침</a>을 확인해 주세요. 호스팅 계약의 상세 처리·국외 이전 조건은 최종 정책 검토 대상입니다.</p><h2>브라우저에 저장하는 언어 설정</h2><p>언어를 선택하면 선택한 언어만 이 브라우저의 저장 공간(localStorage)에 저장해 다음 방문에 사용합니다. 이 값은 서버로 보내지 않으며, 브라우저에서 이 사이트의 데이터를 삭제하면 지워집니다.</p><h2>직접 보내신 문의</h2><p>이메일을 보내면 발신 주소·본문·첨부와 직접 적어 주신 앱·기기 정보를 운영자의 Gmail 메일함으로 받아 답변·오류 확인에 사용합니다. 처리 종료 후 90일 이내에 메일·첨부·관리 가능한 복사본과 휴지통에서 삭제합니다. 법령상 보존 등 예외는 별도로 확인하며 메일 서비스의 별도 백업 보관 기간까지 임의로 보장하지 않습니다.</p><h2>게임·앱의 개인정보는 별도 안내합니다</h2><p>이 안내를 모든 앱의 단일 개인정보처리방침으로 사용하지 않습니다. 광고·저장·분석·계정 기능은 앱별로 다를 수 있으므로 <a href="/apps/">해당 앱의 개인정보 페이지</a>를 확인해 주세요.</p><h2>권리 행사와 변경</h2><p>열람·정정·삭제 등 요청은 위 이메일로 보내실 수 있습니다. 처리 내용을 바꾸면 이 페이지의 일자와 안내를 갱신합니다. 법적 처리 근거·계약상 역할·국외 처리 세부 조건은 정식 출시 정책 확정 전 추가 검토합니다.</p></article></div>'''
    write_page('privacy','웹사이트 개인정보 안내',privacy)
    routes=['','apps','about','support','privacy']
    # Deliberately absent from navigation, the registry directory and sitemap.
    japanese_page(apps)
    fox_page(apps)
    routes.append('fox')
    accounting_page(apps)
    draft_slugs={d['slug'] for d in drafts}
    help_slugs={a['slug'] for a in json.loads((ROOT/'content/app-help.json').read_text(encoding='utf-8'))}
    for app in apps+drafts:
        slug=app['slug']
        if slug in help_slugs:
            continue
        draft=slug in draft_slugs
        for part,path,_,suffix in PARTS:
            content=ROOT/'content'/slug/(part+'.html')
            if not content.is_file():
                raise ValueError(f'Missing page: {content}')
            text=content.read_text(encoding='utf-8')
            if not draft and 'data-skeleton' in text:
                raise ValueError(f'Unfinished skeleton page: {content}')
            route=('apps/'+slug+'/'+path).rstrip('/')
            write_page(route,app['name']+suffix,app_page(app,part,text,draft),noindex=draft)
            if not draft:
                routes.append(route)
    # Opened from an invitation message; kept out of navigation and the sitemap.
    write_page('apps/pawcradle/friend','멍멍요람 친구 초대','<div class="wrap">'+(ROOT/'content/pawcradle/friend.html').read_text(encoding='utf-8')+'</div>',noindex=True)
    write_page('apps/pawcradle/invite','멍멍요람 가족 초대','<div class="wrap">'+(ROOT/'content/pawcradle/invite.html').read_text(encoding='utf-8')+'</div>',noindex=True)
    routes.extend(app_help_pages({a['slug']:a for a in apps}))
    routes.extend(go_pages())
    write_page('','페이지를 찾을 수 없습니다','<div class="wrap"><article class="doc"><h1>페이지를 찾을 수 없습니다</h1><p><a class="button" href="/apps/">게임과 앱 살펴보기 ↗</a></p></article></div>',filename='404.html')
    missing=write_dictionaries(locales)
    (OUT/'.nojekyll').write_text('',encoding='utf-8',newline='\n')
    (OUT/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+ORIGIN+'/sitemap.xml\n',encoding='utf-8',newline='\n')
    (OUT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+ORIGIN+'/'+(r+'/' if r else '')+'</loc></url>' for r in routes)+'</urlset>',encoding='utf-8',newline='\n')
    print(json.dumps({'apps':len(apps),'pages':len(routes)+1,'untranslated':missing,'output':str(OUT)}))


if __name__=='__main__':
    main()
