"""Bounded historical trade batches for the saved comparison chart."""
import datetime as dt
from concurrent.futures import ThreadPoolExecutor
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from backend import property as prop
from tools.property_watch import group_trades, monthly_series, load_watch_rules

router = APIRouter(prefix='/api/property-move', tags=['property-move'])


def month_window(start: str, end: str) -> list[str]:
    try:
        first, last = (dt.date.fromisoformat(s + '-01') for s in (start, end))
    except ValueError:
        raise HTTPException(422, '조회 월을 YYYY-MM 형식으로 입력해 주세요.') from None
    count = (last.year - first.year) * 12 + last.month - first.month + 1
    if not 1 <= count <= 12 or first.year < 2000 or last > dt.date.today().replace(day=1):
        raise HTTPException(422, '한 번에 과거 12개월 이내의 기간을 조회할 수 있어요.')
    n = first.year * 12 + first.month - 1
    return [f'{(n+i)//12:04d}-{(n+i)%12+1:02d}' for i in range(count)]


@router.get('/history')
def history(start: Annotated[str, Query(pattern=r'^\d{4}-\d{2}$')],
            end: Annotated[str, Query(pattern=r'^\d{4}-\d{2}$')],
            owner: Literal['together', 'me', 'partner'] = 'together', home_id: str = ''):
    from backend.property_move import read_plan
    months = month_window(start, end)
    key = prop.market_key()
    if not key:
        return {'configured': False, 'months': months, 'series': [], 'baseline': None}
    candidates = read_plan(owner)['candidates']
    homes = prop.list_homes(owner)['homes']
    home = next((h for h in homes if h['asset']['id'] == home_id), None)
    address = ((home.get('detail') or {}).get('address') or {}) if home else {}
    codes = {c.get('address', {}).get('sigungu_code') for c in candidates if c.get('address')}
    codes.add(address.get('sigungu_code'))
    jobs = [(code, month) for code in sorted(c for c in codes if c) for month in months]

    def fetch(job):
        code, month = job
        try:
            return code, month, prop._month_trades(code, month.replace('-', ''), key)
        except HTTPException:
            return code, month, None

    with ThreadPoolExecutor(max_workers=4) as pool:
        batches = list(pool.map(fetch, jobs))
    rows = {code: [r for c, _, batch in batches if c == code and batch is not None for r in batch] for code in codes if code}
    missing = {code: [month for c, month, batch in batches if c == code and batch is None] for code in codes if code}
    limit = load_watch_rules()['large_area_m2']
    series = []
    for candidate in candidates:
        a = candidate.get('address') or {}
        code = a.get('sigungu_code')
        members = candidate.get('members') or ([{'name': '', 'jibun': a['jibun']}] if a.get('jibun') else [])
        matched = group_trades(rows.get(code, []), members) if members else []
        areas = sorted({int(r['area']) for r in matched if r['area'] <= limit})
        series.append({'id': candidate['id'], 'unavailable_months': missing.get(code, months) if members else months,
                       'areas': [{'area': area, 'monthly': monthly_series([r for r in matched if int(r['area']) == area and r['area'] <= limit])} for area in areas]})
    baseline = None
    if home:
        detail = home.get('detail') or {}
        code, area = address.get('sigungu_code'), detail.get('area_m2')
        matched = prop.match_trades(rows.get(code, []), address.get('building') or home['asset']['name'], area, jibun=address.get('jibun')) if code and area else []
        baseline = {'monthly': monthly_series(matched), 'unavailable_months': missing.get(code, months) if area else months}
    return {'configured': True, 'months': months, 'series': series, 'baseline': baseline}
