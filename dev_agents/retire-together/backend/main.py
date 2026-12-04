"""Local single-household app: profile, manual ledger and strategy display."""
import asyncio
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from typing import Literal
from uuid import UUID

from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError
import yaml

from backend.strategies import StrategyDisplay, load_strategy_display
from backend import storage, rebalance, registration, google_api, holdings, workbook, portfolio, retirement, property, property_move
from backend import auth
from backend import household_invites
from backend import shared_data
from backend import pension_review, trade_journal
from backend import stock_market, stock_briefing, stock_account_report, stock_brief_report
from backend import household_book

@asynccontextmanager
async def lifespan(app):
    task = asyncio.create_task(pension_review.scheduler())
    yield
    task.cancel()
    with suppress(asyncio.CancelledError):
        await task


app = FastAPI(lifespan=lifespan, title="둘이서은퇴 · 로컬 API", version="0.1.0", docs_url="/api/docs",
              redoc_url=None, openapi_url="/api/openapi.json")
app.middleware("http")(auth.boundary)
app.include_router(auth.router)          # SHARE-02 웹 로그인·서버 세션·고정 오너
app.include_router(household_invites.router)  # SHARE-04 초대·공유·접근 해제
app.include_router(shared_data.router)  # SHARE-05 고정 멤버 자료·백업/이전/복구
app.include_router(registration.router)   # REG-01 자산 등록(사진·파일) — Claude 담당
app.include_router(google_api.router)     # SHEET-01 구글 시트 연결 — Claude 담당
app.include_router(stock_market.router)
app.include_router(stock_briefing.router)
app.include_router(stock_account_report.router)
app.include_router(stock_brief_report.router)
app.include_router(holdings.router)       # 보유 종목 손익 — Claude 담당 (CALCULATION_RULES §7)
app.include_router(pension_review.router)
app.include_router(trade_journal.router)
app.include_router(household_book.router)  # HB-01 가계부 월 합계·돈의 흐름
app.include_router(workbook.router)       # 엑셀처럼 보는 첫 화면·한 줄 요약·보고서 — Claude 담당
app.include_router(portfolio.router)      # 리밸런싱 시트 포트폴리오 고르기·직접 설정 — Claude 담당
app.include_router(retirement.router)     # RETIRE-01 은퇴 시트 연금 계획·수령 시뮬레이션 — Claude 담당
app.include_router(property.router)       # PROPERTY-02 부동산 메뉴 집 등록(주소·산 가격·거주 형태·대출 연결) — Claude 담당
from backend import property_discovery
app.include_router(property_discovery.router)
app.include_router(property_move.router)  # PROPERTY-MOVE 갈아타기 목표·후보·자금 계획 — Codex


@app.get("/api/health")
def health():
    return {"status": "ok", "mode": auth.auth_config.mode(), "broker_connected": False}

@app.get("/api/family")
def family():
    return storage.get_family()

@app.put("/api/family")
def save_family(data: storage.FamilyInput):
    return storage.save_family(data)

@app.get("/api/assets")
def assets():
    from backend import registration
    from backend.retirement import layer_of
    from tools.assets import load_accounts
    accts = load_accounts(registration.accounts_path())
    # pension_layer_effective: 고른 값이 없을 때 이름으로 추측한 층. 화면이 "지금 이렇게 보고 있어요"를 보여 주기 위한 읽기 전용 값
    return [{**a, "pension_layer_effective": layer_of(a, accts) if a.get("pocket") == "retirement" else None} for a in storage.list_assets()]

@app.post("/api/assets", status_code=201)
def create_asset(data: storage.AssetCreate):
    return storage.create_asset(data)

@app.put("/api/assets/{asset_id}")
def update_asset(asset_id: UUID, data: storage.AssetUpdate):
    return storage.update_asset(asset_id, data)

@app.delete("/api/assets/{asset_id}", status_code=204)
def delete_asset(asset_id: UUID, version: int = Query(ge=1)):
    storage.delete_asset(asset_id, version)
    return Response(status_code=204)

@app.get("/api/dashboard")
def dashboard(owner: Literal["together", "me", "partner"] = "together"):
    return storage.dashboard(owner)


@app.get("/api/strategies", response_model=list[StrategyDisplay])
def strategies():
    try:
        return load_strategy_display()
    except (OSError, yaml.YAMLError, ValidationError, KeyError, TypeError, AttributeError):
        raise HTTPException(status_code=503, detail="전략 규칙을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.") from None


@app.get("/api/rebalance/options")
def rebalance_options(owner: Literal["together", "me", "partner"] = "together"):
    return rebalance.options(owner)


@app.post("/api/rebalance/preview")
def rebalance_preview(data: rebalance.PreviewInput):
    try:
        return rebalance.preview(data)
    except (OSError, yaml.YAMLError, ValidationError, KeyError, TypeError, ValueError, AttributeError):
        raise HTTPException(503, "계산에 필요한 규칙을 확인할 수 없습니다. 설정을 확인해 주세요.") from None


from backend.property_history import router as property_history_router
app.include_router(property_history_router)

dist = Path(__file__).resolve().parents[1] / "web" / "dist"
if dist.is_dir():
    # Only the compiled public UI is served. No project-root mount, no uploads.
    # Hash routing keeps unknown paths a 404 instead of masking API failures.
    app.mount("/", StaticFiles(directory=dist, html=True), name="web")
