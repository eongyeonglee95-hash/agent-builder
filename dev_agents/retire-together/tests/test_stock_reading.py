import datetime as dt
import json
import pytest
from tools.stock_reading import select_articles
from tools.report_ai import ReportAIError

NOW = dt.datetime(2026, 11, 24, 12, tzinfo=dt.timezone.utc)
SYMBOLS = [{'name': 'Amazon', 'ticker': 'AMZN'}]
BASE = 'https://www.bloomberg.com/news/articles/2026-11-24/'


def item(slug='test', **kw):
    return {'title': '실적 발표', 'url': BASE + slug, 'published_at': '2026-11-24',
            'category': '보유 종목', 'related_symbols': ['AMZN'], 'reason': '보유 기업의 실적 확인', 'event_key': slug, **kw}


def choose(items, sources=None):
    return select_articles({'text': json.dumps({'articles': items}),
                            'sources': [{'url': x['url']} for x in items] if sources is None else sources}, SYMBOLS, NOW)


def test_only_cited_links_no_fabricated_urls_or_lookalike_domains():
    items = [item('real'), item('invented'), item('spoof', url='https://www.bloomberg.com.evil.test/news/articles/2026/test')]
    result = choose(items, [{'url': items[0]['url']}, {'url': items[2]['url']}])
    assert [r['url'] for r in result] == [BASE + 'real']
    assert result[0]['full_text_verified'] is False


def test_deduplicate_events_and_tracking_links_cap_at_ten():
    items = [item(), item(url=BASE + 'test?utm_source=x'), item('other', event_key='test')]
    items += [item(str(i)) for i in range(20)]
    result = choose(items)
    assert len(result) == 10
    assert all('?' not in a['url'] for a in result)
    assert BASE + 'other' not in [r['url'] for r in result]


def test_old_future_and_unknown_times_are_not_misrepresented():
    result = choose([item('old', published_at='2026-11-01'), item('future', published_at='2026-11-25'),
                     item('missing', published_at=None), item('invalid', published_at='not known'),
                     item('naive', published_at='2026-11-24T01:00:00')])
    assert [r['published_at'] for r in result] == [None, None, '2026-11-24']


def test_no_invented_related_symbols_and_no_padding():
    assert choose([item(related_symbols=['UNKNOWN'])]) == []
    assert len(choose([item()])) == 1
    assert choose([]) == []


def test_bad_output_fails_safely():
    with pytest.raises(ReportAIError):
        select_articles({'text': 'not json'}, SYMBOLS, NOW)


def test_old_article_cannot_bypass_window_by_omitting_publication_time():
    assert choose([item(url='https://www.bloomberg.com/news/articles/2026-10-01/old', published_at=None)]) == []
