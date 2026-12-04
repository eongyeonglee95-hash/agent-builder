"""Pure snapshot account analysis. No price history, news, or inferred targets."""
from collections import defaultdict


def account_facts(data, shock_pct):
    rows = data['holdings']
    total = sum(r['value'] for r in rows)
    groups = {}
    classes = defaultdict(int)
    for r in rows:
        key = ('ticker', r['ticker']) if r.get('ticker') else ('name', r['ticker_name'])
        p = groups.setdefault(key, {'name': r['ticker_name'], 'ticker': r.get('ticker'), 'value': 0, 'known_value': 0, 'cost': 0, 'rows': 0, 'cost_known': 0})
        p['value'] += r['value']; p['rows'] += 1
        if r.get('buy_value') is not None and r['buy_value'] > 0:
            p['cost'] += r['buy_value']; p['known_value'] += r['value']; p['cost_known'] += 1
        group = r.get('stock_group')
        classes[group if group in ('kr', 'us', 'em', 'income') else 'unknown'] += r['value']
    positions = sorted(groups.values(), key=lambda p: p['value'], reverse=True)
    for i, p in enumerate(positions):
        p['id'] = f'position_{i}'
        p['weight'] = round(p['value'] / total * 100, 2) if total else 0
        complete = p['rows'] == p['cost_known']
        p['pnl'] = p['value'] - p['cost'] if complete else None
        p['return_rate'] = round(p['pnl'] / p['cost'] * 100, 2) if complete and p['cost'] else None
    cost = sum(p['cost'] for p in positions)
    known_value = sum(p['known_value'] for p in positions)
    known = sum(p['cost_known'] for p in positions)
    known_pnl = known_value - cost if known else None
    top = positions[0] if positions else None
    top_three = round(sum(p['value'] for p in positions[:3]) / total * 100, 2) if total else None
    losses = sorted([p for p in positions if p['pnl'] is not None and p['pnl'] < 0], key=lambda p: p['pnl'])[:3]
    gains = sorted([p for p in positions if p['pnl'] is not None and p['pnl'] > 0], key=lambda p: p['pnl'], reverse=True)[:3]
    impact = round(-top['value'] * shock_pct / 100) if top else 0
    impact_pct = round(-top['value'] / total * shock_pct, 2) if top and total else None
    labels = {'kr': '국내', 'us': '미국', 'em': '신흥국·테마', 'income': '배당·리츠', 'unknown': '분류 미확인'}
    classifications = [{'name': labels.get(k, '분류 미확인'), 'value': v, 'weight': round(v / total * 100, 2) if total else 0} for k, v in sorted(classes.items(), key=lambda x: -x[1])]
    # No account identifiers, quantities, prices, or monetary amounts in the AI packet.
    evidence = {
        'coverage': {'rows': len(rows), 'cost_known': known, 'cost_coverage_pct': round(known_value / total * 100, 2) if total else 0},
        'concentration': {'top_name': top['name'] if top else None, 'top_weight': top['weight'] if top else None, 'top_three_weight': top_three, 'positions': len(positions)},
        'performance': {'known_cost_return_rate': round(known_pnl / cost * 100, 2) if cost else None, 'complete': known == len(rows)},
        'positions': [{'name': p['name'], 'weight': p['weight'], 'return_rate': p['return_rate'], 'cost_complete': p['cost_known'] == p['rows']} for p in positions],
        'classification': [{'name': p['name'], 'weight': p['weight']} for p in classifications],
        'scenario': {'name': top['name'] if top else None, 'assumed_drop_pct': shock_pct, 'portfolio_change_pct': impact_pct, 'assumption': '다른 종목·환율·보유수량 불변. 전망 아님.'},
        'basis': {'dates': sorted({a['as_of'] for a in data['accounts'] if a.get('as_of')}), 'undated_accounts': sum(not a.get('as_of') for a in data['accounts']), 'stale_accounts': sum(bool(a.get('stale')) for a in data['accounts']), 'price_basis': '등록 잔고 · 시세 미반영'},
        'missing': ['가격·입출금 이력이 없어 연환산 수익률·최대 낙폭·지수 대비 성과 계산 불가', '업종·환노출 데이터 없음. 등록 분류를 실제 업종·통화 비중으로 해석하지 않음', '목표 비중·투자 기간·감내 손실 미설정. 재배분·적합성 판단 보류', '예수금·연금·실현손익·배당·수수료·세금 제외'],
    }
    return {'total_value': total, 'known_cost': cost if known else None, 'known_pnl': known_pnl,
            'positions': positions, 'classifications': classifications,
            'loss_drivers': [p['id'] for p in losses], 'gain_drivers': [p['id'] for p in gains],
            'scenario_amount': impact, 'evidence': evidence}
