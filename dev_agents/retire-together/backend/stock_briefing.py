"""On-demand public news briefing. No balance amounts or account identifiers sent to AI."""
import datetime as dt
import json
import threading
from typing import Literal
from zoneinfo import ZoneInfo
from fastapi import APIRouter, HTTPException
from backend.holdings import holdings
from tools.property_web_research import research
from tools.report_ai import ReportAIError, generate

router = APIRouter(prefix='/api/stock-briefing', tags=['stocks'])
_lock = threading.Lock()
from tools.stock_reading import prompt, select_articles, eligible_sources



@router.post('')
def briefing(owner: Literal['together', 'me', 'partner'] = 'together'):
    if not _lock.acquire(blocking=False):
        raise HTTPException(429, '뉴스 분석 중입니다. 잠시 후 다시 시도해 주세요.')
    try:
        data = holdings(owner=owner, live=False, asset_class='stock', pocket='cash')
        symbols = list({(r.get('ticker'), r['ticker_name']): {'ticker': r.get('ticker'), 'name': r['ticker_name']}
                        for r in data['holdings']}.values())
        if not symbols:
            raise HTTPException(422, '분석할 보유 종목을 먼저 등록해 주세요.')
        now = dt.datetime.now(ZoneInfo('Asia/Seoul'))
        # Bound search cost; scope is explicit in both response and screen.
        selected = symbols[:12]
        query = json.dumps({'checked_at': now.isoformat(), 'stocks': selected,
                            'search_from': (now - dt.timedelta(days=7)).date().isoformat(),
                            'topics': ['보유 종목 실적과 기업 사건', '미국 주식시장 S&P 500 나스닥', '연준 물가 국채 금리 달러', 'AI 반도체 주요 업종'],
                            'price_status': '앱의 일간 시세와 연결되지 않은 공개 뉴스 조사. 가격 움직임은 출처로 별도 확인.'}, ensure_ascii=False)
        try:
            result = research(query, instructions=prompt())
            articles = select_articles(result, selected, now)
            candidates = eligible_sources(result, now)
            if not articles and candidates:
                # Search can return current sources but select an old story. Retry selection
                # once using only date-checked metadata, without opening any article.
                refined = generate(prompt() + '\n추가 지침: 재검색하지 말고 제공된 공개 검색 후보만으로 선정하세요. url_date는 링크 날짜로 발표 시각이 아니며, 발표 시각을 확인할 수 없으면 null입니다.',
                                   json.dumps({'checked_at': now.isoformat(), 'stocks': selected, 'candidates': candidates}, ensure_ascii=False))
                articles = select_articles({'text': refined, 'sources': result['sources']}, selected, now)
        except ReportAIError as error:
            raise HTTPException(503, str(error)) from None
        return {'articles': articles, 'created_at': dt.datetime.now(ZoneInfo('Asia/Seoul')).isoformat(),
                'symbols': selected, 'total_symbols': len(symbols), 'limit': 10}
    finally:
        _lock.release()
