from copy import deepcopy

import pytest

from backend.rebalance_status import rebalance_statuses


@pytest.mark.parametrize(("result", "state", "reason"), [
    ({"classes": [{}], "triggered": False}, "in_range", None),
    ({"classes": [{}], "triggered": True, "blocked_reason": "종목 확인"}, "adjustment_needed", None),
    ({"error": "미분류 종목"}, "unavailable", "미분류 종목"),
    ({"classes": [], "triggered": False}, "unavailable", "자산군 계산 결과 없음"),
    ({"classes": [{}]}, "unavailable", "범위 판정 결과 없음"),
    (None, "unavailable", "잔고 확인 필요"),
])
def test_pool_verdict(result, state, reason):
    accounts = {"a": {"pocket": "pension"}}
    pools = {"p": {"accounts": ["a"]}}
    results = [] if result is None else [{"pool_id": "p", **result}]
    original = deepcopy((accounts, pools, results))
    status, = rebalance_statuses(accounts, pools, results)
    assert (status["status"], status["reason"]) == (state, reason)
    assert (accounts, pools, results) == original


def test_owner_inactive_cash_and_unassigned_accounts():
    accounts = {
        "me": {"pocket": "pension", "owner": "me"},
        "partner": {"pocket": "pension", "owner": "spouse"},
        "inactive": {"pocket": "pension", "active": False},
        "cash": {"pocket": "cash"},
    }
    pools = {"p": {"accounts": ["partner", "inactive"]}, "empty": {"accounts": []}}
    assert rebalance_statuses(accounts, pools, [], "me") == [
        {"account_id": "me", "label": "me", "status": "unassigned", "reason": "리밸런싱 묶음 없음"}
    ]
    status, = rebalance_statuses(accounts, pools, [], "partner")
    assert status["account_ids"] == ["partner"]
    assert status["status"] == "unavailable"
    assert len(rebalance_statuses(accounts, pools, [])) == 2


def test_no_accounts_is_not_a_success_verdict():
    assert rebalance_statuses({}, {}, []) == []
