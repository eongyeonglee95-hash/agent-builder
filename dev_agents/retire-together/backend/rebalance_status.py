"""등록 계좌와 묶음 계산 결과의 상태 판정. 파일·네트워크 접근 없음."""
from __future__ import annotations


def rebalance_statuses(
    accounts: dict[str, dict],
    pools: dict[str, dict],
    results: list[dict],
    owner: str = "together",
) -> list[dict]:
    """활성 연금 계좌만 판정한다. results는 workbook의 계산된 pools 목록.

    계산 결과가 없는 묶음도 잔고 확인 대상으로 남긴다. 주문 보류 여부는
    목표 범위 판정과 별개이며, 조정 필요 상태를 정상으로 바꾸지 않는다.
    """
    eligible = {
        aid: account for aid, account in accounts.items()
        if account.get("active", True) is not False
        and account.get("pocket") in {"pension", "retirement"}
        and (owner == "together" or
             ("partner" if account.get("owner") in {"spouse", "partner"} else "me") == owner)
    }
    by_id = {result["pool_id"]: result for result in results}
    represented: set[str] = set()
    statuses = []
    for pid, pool in pools.items():
        ids = [aid for aid in pool.get("accounts", []) if aid in eligible]
        if not ids:
            continue
        represented.update(ids)
        result = by_id.get(pid)
        reason = None
        if result is None:
            reason = "잔고 확인 필요"
        elif result.get("error"):
            reason = result["error"]
        elif not result.get("classes"):
            reason = "자산군 계산 결과 없음"
        elif not isinstance(result.get("triggered"), bool):
            reason = "범위 판정 결과 없음"
        state = "unavailable" if reason else (
            "adjustment_needed" if result["triggered"] else "in_range"
        )
        statuses.append({"pool_id": pid, "label": pool.get("label") or pid,
                         "account_ids": ids, "status": state, "reason": reason})
    for aid, account in eligible.items():
        if aid not in represented:
            statuses.append({"account_id": aid, "label": account.get("label") or aid,
                             "status": "unassigned", "reason": "리밸런싱 묶음 없음"})
    return statuses
