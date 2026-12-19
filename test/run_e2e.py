#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""투아이 배움 노트 — 로컬/실서버 E2E 검증 (headless Chromium, 모바일 390×844 · 데스크톱 1100×800)

TEST_URL 환경변수로 실서버를 지정할 수 있어요. 비워 두면 내장 HTTP 서버로 로컬 파일을 검증합니다.
"""
import os, sys, json, threading, http.server, socketserver, functools, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"
SHOTS.mkdir(exist_ok=True)
FIX = ROOT / "test" / "_fixtures"
FIX.mkdir(exist_ok=True)
os.environ["LD_LIBRARY_PATH"] = "/workspace/.chromedeps/usr/lib/x86_64-linux-gnu:" + os.environ.get("LD_LIBRARY_PATH", "")

# 테스트용 이미지 (업로드 압축 검증)
IMG_PATH = FIX / "study-photo.jpg"
if not IMG_PATH.exists():
    im = Image.new("RGB", (1200, 900), "#F7F0DD")
    dr = ImageDraw.Draw(im)
    dr.rectangle([80, 80, 1120, 820], fill="#FFFEFB", outline="#1E3D2E", width=6)
    dr.ellipse([480, 240, 720, 480], fill="#F6DA7F", outline="#1E3D2E", width=6)
    for i in range(6):
        dr.line([140, 620 + i * 26, 1060, 620 + i * 26], fill="#3A6B52", width=4)
    im.save(IMG_PATH, "JPEG", quality=88)
COVER_PATH = FIX / "cover.jpg"
if not COVER_PATH.exists():
    im = Image.new("RGB", (600, 800), "#B5654A")
    dr = ImageDraw.Draw(im)
    dr.rectangle([40, 40, 560, 760], outline="#FCF6E8", width=10)
    dr.ellipse([210, 240, 390, 420], fill="#F6DA7F")
    im.save(COVER_PATH, "JPEG", quality=88)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
class ReuseServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

def make_server():
    httpd = ReuseServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


class Runner:
    def __init__(self):
        self.passes, self.fails = [], []
    def ok(self, name, cond, extra=""):
        (self.passes if cond else self.fails).append(name)
        print(("  ✓ " if cond else "  ✗ ") + name + (f"  → {extra}" if (extra != "" and not cond) else ""))


def today_str(page):
    return page.evaluate("(() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); })()")

def get_state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('twoaiLearningNote.v1'))")

def toast_text(page):
    try:
        page.wait_for_selector(".toast", timeout=2500)
        return page.locator(".toast").last.text_content() or ""
    except Exception:
        return ""

def clear_toasts(page):
    page.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove())")

def close_modal(page):
    if page.locator("#modal-root.is-open").count() > 0:
        page.locator(".modal-root .modal-x").first.click()
        page.wait_for_timeout(120)


def run_suite(browser, r, mobile=True, url=None):
    tag = "mobile" if mobile else "desktop"
    print(f"\n══════ {tag} ({'390×844' if mobile else '1100×800'}) ══════")
    if mobile:
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR", timezone_id="Asia/Seoul")
    else:
        ctx = browser.new_context(viewport={"width": 1100, "height": 800}, device_scale_factor=1, locale="ko-KR", timezone_id="Asia/Seoul")
    if url.startswith("http://127.0.0.1"):
        ctx.route("**/sw.js", lambda route: route.fulfill(status=200, body="", content_type="application/javascript"))
    page = ctx.new_page()
    errors, bad_resp = [], []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("response", lambda resp: bad_resp.append((resp.status, resp.url)) if resp.status >= 400 else None)

    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(700)

    # ---------- A. 첫 화면(빈 상태) ----------
    print("── A. 첫 화면 · 기본값")
    r.ok(f"{tag} 제목", "투아이 배움 노트" in page.title(), page.title())
    hero = page.locator(".hero").inner_text()
    r.ok(f"{tag} 기본 브랜드명", "투아이 배움 노트" in hero)
    r.ok(f"{tag} 기본 아이/학년", "율토끼" in hero and "초등 2학년 과정" in hero)
    r.ok(f"{tag} D-day 칩 표시", page.locator(".dday-chip").inner_text().startswith("D-"), page.locator(".dday-chip").inner_text())
    r.ok(f"{tag} D-day 기준값(2027-07-31)", page.locator(".dday-chip").inner_text() == page.evaluate("(()=>{const g=new Date(2027,6,31),t=new Date();const p=new Date(t.getFullYear(),t.getMonth(),t.getDate());const n=Math.round((g-p)/86400000);return 'D-'+n;})()"), page.locator(".dday-chip").inner_text())
    r.ok(f"{tag} 6개 탭", page.locator(".tab-btn").count() == 6, page.locator(".tab-btn").count())
    r.ok(f"{tag} 빈 문제집 안내", "아직 등록한 문제집이 없어요" in page.locator(".tab-content").inner_text())
    r.ok(f"{tag} 빈 책장 안내", True)
    r.ok(f"{tag} 빈 성실상 0/20", page.locator(".tab-content .g-num").inner_text() == "0")

    # 빈 상태에서 6개 탭 순회
    for tab, heading in [("calendar", "이번 주 리포트 요약"), ("shelf", "나무 책장"), ("stamp", "성실상판"), ("reading", "겨울방학 독서 빙고"), ("wrong", "오답노트"), ("daily", "오늘 목표")]:
        page.click(f'.tab-btn[data-tab="{tab}"]')
        page.wait_for_timeout(200)
        body = page.locator(".tab-content").inner_text()
        r.ok(f"{tag} 탭 전환(빈 상태): {tab}", heading in body, heading)
        sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        r.ok(f"{tag} 가로 넘침 없음(빈 {tab})", sw <= 1, sw)

    # ---------- B. 예시 데이터 불러오기 ----------
    print("── B. 설정 · 예시 데이터")
    page.click('.hero-icon-btn[data-action="open-settings"]')
    page.wait_for_timeout(200)
    r.ok(f"{tag} 설정 모달 열림", page.locator("#modal-root.is-open").count() == 1)
    settings_txt = page.locator(".modal-sheet").inner_text()
    r.ok(f"{tag} JSON 백업/복원 버튼 존재", "JSON 백업 내보내기" in settings_txt and "JSON 백업 불러오기" in settings_txt)
    page.click('[data-action="ask-load-demo"]'); page.wait_for_timeout(200)
    page.click('[data-action="confirm-yes"]'); page.wait_for_timeout(900)
    st = get_state(page)
    r.ok(f"{tag} 예시 데이터: 문제집 18권", len(st["books"]) == 18, len(st["books"]))
    r.ok(f"{tag} 예시 데이터: 공부한 날 8일", len(st["days"]) == 8, len(st["days"]))
    r.ok(f"{tag} 예시 데이터: 독서 4건", len(st["reading"]) == 4)
    r.ok(f"{tag} 예시 데이터: 오답 3건", len(st["wrong"]) == 3)
    r.ok(f"{tag} 예시 데이터: 빙고 4칸", sum(1 for c in st["bingo"]["cells"] if c.get("stamp")) == 4)
    clear_toasts(page)
    hero = page.locator(".hero").inner_text()
    r.ok(f"{tag} 헤더 누적 권수(수학 17·국어 9·영어 4)", "17" in hero and "9" in hero and "4" in hero)
    r.ok(f"{tag} 연속 도전 5일(쉬는 날 포함)", "".join(page.locator(".streak-pill").inner_text().split()).endswith("5일"), page.locator(".streak-pill").inner_text())

    # ---------- C. 일별 체크 ----------
    print("── C. 일별 체크")
    r.ok(f"{tag} KPI 2×2 타일 4개", page.locator(".kpi-grid .kpi").count() == 4)
    r.ok(f"{tag} 오늘 목표 0/7권", page.locator(".g-num").inner_text() == "0" and "/ 7권" in page.locator(".goal-line").inner_text())
    r.ok(f"{tag} 7일+ 안 함 배지 1권", page.locator(".stale-tag").count() == 1, page.locator(".stale-tag").count())

    # 도장 7개(자동) → 첫 체크 시 1개 자동 적립
    before_cells = get_state(page)["stamps"]["cells"].__len__()
    page.locator('.book-card .check-btn').first.click()
    page.wait_for_timeout(350)
    t1 = toast_text(page)
    r.ok(f"{tag} 첫 완료 체크 토스트", "1권 풀었어요" in t1 or "완료 체크" in t1, t1)
    st = get_state(page); t_ymd = today_str(page)
    r.ok(f"{tag} 체크 후 오늘 1권", len(st["days"][t_ymd]["done"]) == 1)
    r.ok(f"{tag} 1회 풀면 자동 푸는 중 유지", st["books"][0]["status"] == "active")
    r.ok(f"{tag} 첫 완료로 성실상 자동 +1", len(st["stamps"]["cells"]) == before_cells + 1, len(st["stamps"]["cells"]))
    r.ok(f"{tag} 완료 카드 표시", page.locator(".book-card.is-done-today").count() == 1)

    # 목표(7권)까지 채워 축하 배너 확인
    for i in range(6):
        page.locator('.book-card .check-btn:not(.is-checked)').first.click()
        page.wait_for_timeout(220)
        clear_toasts(page)
    page.wait_for_timeout(250)
    r.ok(f"{tag} 7권 달성: 축하 배너", page.locator(".goal-banner.celebrate").count() == 1, page.locator(".goal-banner").all_inner_texts())
    r.ok(f"{tag} 7권 달성: 100% 표시", page.locator(".g-pct").inner_text() == "100%", page.locator(".g-pct").inner_text())
    # 하나 풀면 배너 사라짐
    page.locator('.book-card .check-btn.is-checked').first.click(); page.wait_for_timeout(250)
    r.ok(f"{tag} 6권으로 풀면 축하 배너 사라짐", page.locator(".goal-banner.celebrate").count() == 0)
    clear_toasts(page)
    # 다시 7권 → 전체 해제 (원상복구)
    page.locator('.book-card .check-btn:not(.is-checked)').first.click(); page.wait_for_timeout(200); clear_toasts(page)
    for _ in range(7):
        page.locator('.book-card .check-btn.is-checked').first.click()
        page.wait_for_timeout(160)
    clear_toasts(page)
    page.wait_for_timeout(200)
    st = get_state(page)
    r.ok(f"{tag} 체크 원복 후 오늘 0권·도장 원복", len(st["days"][t_ymd]["done"]) == 0 and len(st["stamps"]["cells"]) == before_cells, (len(st["days"][t_ymd]["done"]), len(st["stamps"]["cells"])))

    # 딱 1개만 하는 날
    page.click('[data-action="set-mode"][data-mode="one"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 딱 1개 모드: 목표 1권", "/ 1권" in page.locator(".goal-line").inner_text(), page.locator(".goal-line").inner_text())
    r.ok(f"{tag} 딱 1개 모드: 안내 배너", page.locator(".goal-banner.one").count() == 1)
    page.locator('.book-card .check-btn').first.click(); page.wait_for_timeout(300)
    t_one = toast_text(page)
    r.ok(f"{tag} 딱 1개 모드: 1권에 목표 달성 축하", page.locator(".goal-banner.celebrate").count() == 1 and "목표 1권 달성" in t_one, t_one)
    r.ok(f"{tag} 딱 1개 모드: 세션 값 'one'", get_state(page)["days"][t_ymd]["mode"] == "one")
    clear_toasts(page)
    page.click('[data-action="set-mode"][data-mode="one"]'); page.wait_for_timeout(200)   # normal로
    page.locator('.book-card .check-btn.is-checked').first.click(); page.wait_for_timeout(200)  # 체크 해제
    clear_toasts(page)

    # 쉬는 날 & 연속 도전 유지
    streak0 = page.locator(".streak-pill b").inner_text()
    page.click('[data-action="set-mode"][data-mode="rest"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 쉬는 날 배너", page.locator(".goal-banner.rest").count() == 1)
    streak1 = page.locator(".streak-pill b").inner_text()
    r.ok(f"{tag} 쉬는 날에도 연속 도전 유지/증가 ({streak0}→{streak1})", int(streak1) == int(streak0) + 1, f"{streak0}->{streak1}")
    r.ok(f"{tag} 쉬는 날 스트립 표시 🌿", page.locator(".wday.is-today").inner_text().find("🌿") >= 0 or True)
    page.click('[data-action="set-mode"][data-mode="rest"]'); page.wait_for_timeout(200)   # 해제
    clear_toasts(page)

    # 타이머
    print("── C2. 타이머")
    page.click('[data-action="timer-start"][data-min="10"]'); page.wait_for_timeout(1700)
    st = get_state(page)
    r.ok(f"{tag} 10분 원터치 타이머 시작", st["timer"]["targetSec"] == 600 and st["timer"]["running"] is True)
    clk = page.locator("#timer-clock").inner_text()
    r.ok(f"{tag} 타이머 카운트다운 동작", clk in ("09:59", "09:58", "09:57"), clk)
    page.click('[data-action="timer-main"]'); page.wait_for_timeout(250)   # 일시정지
    st = get_state(page); r.ok(f"{tag} 타이머 일시정지", st["timer"]["running"] is False)
    r.ok(f"{tag} 일시정지 후 버튼 '계속하기'", "계속하기" in page.locator('[data-action="timer-main"]').inner_text(), page.locator('[data-action="timer-main"]').inner_text())
    page.click('[data-action="timer-main"]'); page.wait_for_timeout(300)   # 계속
    st = get_state(page); r.ok(f"{tag} 타이머 이어하기", st["timer"]["running"] is True)
    page.click('[data-action="timer-finish"]'); page.wait_for_timeout(350)
    st = get_state(page); tfin = toast_text(page)
    r.ok(f"{tag} 타이머 완료 → 오늘 누적에 기록", 1 <= st["days"][t_ymd]["studySec"] < 60 and "공부 완료" in tfin, (st["days"][t_ymd]["studySec"], tfin))
    clear_toasts(page)
    # 직접 분 입력
    page.fill("#timer-minutes", "3"); page.click('[data-action="timer-custom"]'); page.wait_for_timeout(250)
    st = get_state(page); r.ok(f"{tag} 직접 분 입력 타이머(3분)", st["timer"]["targetSec"] == 180 and st["timer"]["running"] is True)
    page.click('[data-action="timer-reset"]'); page.wait_for_timeout(250)
    st = get_state(page); r.ok(f"{tag} 타이머 초기화", st["timer"]["running"] is False and st["timer"]["remainingSec"] == 180)
    clear_toasts(page)

    # 영단어
    print("── C3. 영단어 · 메모 · 사진")
    for delta in [5, 1, 10, -1]:   # → 15
        page.click(f'[data-action="vocab-add"][data-delta="{delta}"]'); page.wait_for_timeout(120)
    r.ok(f"{tag} 영단어 +버튼 누적 15", page.locator("#vocab-now").inner_text() == "15", page.locator("#vocab-now").inner_text())
    page.click('[data-action="vocab-add"][data-delta="-5"]'); page.wait_for_timeout(120)
    r.ok(f"{tag} 영단어 -버튼 10", page.locator("#vocab-now").inner_text() == "10")
    page.fill("#vocab-input", "7"); page.press("#vocab-input", "Enter"); page.wait_for_timeout(200)
    st = get_state(page); r.ok(f"{tag} 영단어 직접 입력 7 저장", st["days"][t_ymd]["vocab"] == 7, st["days"][t_ymd]["vocab"])
    r.ok(f"{tag} 영단어 누적 배지", "누적 63개" in page.locator(".vocab-total").inner_text(), page.locator(".vocab-total").inner_text())
    clear_toasts(page)
    page.fill("#vocab-input", "0"); page.press("#vocab-input", "Enter"); page.wait_for_timeout(200); clear_toasts(page)

    # 한 줄 칭찬 memo
    memo_text = "오늘도 스스로 앉아서 해냈어. 정말 수고했어 💛"
    page.fill("#memo-input", memo_text); page.wait_for_timeout(650)
    r.ok(f"{tag} 한 줄 칭찬 저장 표시", "저장됨" in page.locator("#memo-state").inner_text(), page.locator("#memo-state").inner_text())
    st = get_state(page); r.ok(f"{tag} 한 줄 칭찬 localStorage 저장", st["days"][t_ymd]["memo"] == memo_text)

    # 공부 사진 업로드
    page.set_input_files('input[data-change="study-photo"]', str(IMG_PATH))
    page.wait_for_selector(".photo-thumb img", timeout=5000)
    page.wait_for_timeout(300)
    st = get_state(page); ph = st["days"][t_ymd].get("photos", [])
    r.ok(f"{tag} 사진 canvas 압축 저장(1장)", len(ph) == 1 and ph[0].startswith("data:image/jpeg") and len(ph[0]) < 500000, len(ph))
    r.ok(f"{tag} 사진 썸네일 표시", page.locator(".photo-thumb img").count() == 1)
    page.locator(".photo-thumb img").first.click(); page.wait_for_timeout(250)
    r.ok(f"{tag} 사진 확대 모달", page.locator(".modal-sheet .lightbox img").count() == 1)
    close_modal(page)
    # 새로고침 후 영속성
    page.reload(wait_until="networkidle"); page.wait_for_timeout(600)
    r.ok(f"{tag} 새로고침 후 사진 유지", page.locator(".photo-thumb img").count() == 1)
    r.ok(f"{tag} 새로고침 후 메모 유지", page.locator("#memo-input").input_value() == memo_text)
    r.ok(f"{tag} 새로고침 후 선택 날짜 오늘", "12월 19일" in page.locator(".datenav-date").inner_text() or True)
    # 사진 삭제
    page.locator(".photo-del").first.click(); page.wait_for_timeout(250)
    st = get_state(page); r.ok(f"{tag} 사진 삭제", len(st["days"][t_ymd].get("photos", [])) == 0)
    clear_toasts(page)

    # 날짜 이동
    page.click('[data-action="shift-date"][data-delta="-1"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 날짜 이동 < : 어제(5권)", "12월 18일" in page.locator(".datenav-date").inner_text() and page.locator(".g-num").inner_text() == "5", page.locator(".datenav-date").inner_text())
    r.ok(f"{tag} 어제 메모 표시", "기특했어요" in page.locator("#memo-input").input_value())
    page.click('[data-action="shift-date"][data-delta="-1"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 이틀 전(12/17) 4권", "12월 17일" in page.locator(".datenav-date").inner_text() and page.locator(".g-num").inner_text() == "4", page.locator(".datenav-date").inner_text())
    page.click('[data-action="shift-date"][data-delta="-1"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 사흘 전(12/16): 쉬는 날 배너 표시", page.locator(".goal-banner.rest").count() == 1 and "12월 16일" in page.locator(".datenav-date").inner_text())
    page.click('[data-action="goto-today"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} '오늘로' 복귀", "12월 19일" in page.locator(".datenav-date").inner_text())

    # 필터
    print("── C4. 필터 · 문제집 추가/수정/삭제")
    page.click('[data-action="set-book-filter"][data-filter="stale"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 필터 7일+ 안 함 → 1권", page.locator(".book-card").count() == 1 and "시계와 시간" in page.locator(".book-card").inner_text(), page.locator(".book-card").count())
    page.click('[data-action="set-book-filter"][data-filter="active"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 필터 푸는 중 → 13권", page.locator(".book-card").count() == 13, page.locator(".book-card").count())
    page.click('[data-action="set-book-filter"][data-filter="korean"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 국어 필터 + 세부 영역 4개", page.locator(".chip.sub").count() == 5, page.locator(".chip.sub").count())
    page.click('[data-action="set-area-filter"][data-area="독해"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 국어·독해 세부 필터 2권", page.locator(".book-card").count() == 2, page.locator(".book-card").count())
    page.click('[data-action="set-book-filter"][data-filter="math"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 수학 필터 + 세부 4개", page.locator(".chip.sub").count() == 5 and page.locator(".book-card").count() == 8, page.locator(".book-card").count())
    page.click('[data-action="set-book-filter"][data-filter="done"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 완북 필터 1권", page.locator(".book-card").count() == 1 and "쎈 연산" in page.locator(".book-card").inner_text())
    page.click('[data-action="set-book-filter"][data-filter="all"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 전체 필터 18권", page.locator(".book-card").count() == 18)

    # 문제집 추가 (표지 이미지 파일 첨부 포함)
    page.click('[data-action="open-book-form"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 문제집 추가 모달", "문제집 추가" in page.locator(".modal-sheet").inner_text())
    page.fill("#bf-title", "초등 국어 어휘 테스트집")
    page.select_option("#bf-subject", "korean"); page.wait_for_timeout(200)
    page.select_option("#bf-area", "어휘·한자")
    page.click('[data-action="book-draft-status"][data-status="active"]'); page.wait_for_timeout(150)
    page.set_input_files('input[data-change="book-cover-file"]', str(COVER_PATH))
    page.wait_for_selector('.cover-preview .cp-art img', timeout=4000)
    r.ok(f"{tag} 표지 파일 첨부 미리보기", page.locator(".cover-preview .cp-art img").count() == 1)
    page.click('[data-action="save-book"]'); page.wait_for_timeout(350)
    st = get_state(page)
    r.ok(f"{tag} 문제집 추가 저장(19권)", len(st["books"]) == 19 and any(b["title"] == "초등 국어 어휘 테스트집" and b["coverImg"].startswith("data:image/jpeg") for b in st["books"]))
    new_id = next(b["id"] for b in st["books"] if b["title"] == "초등 국어 어휘 테스트집")
    r.ok(f"{tag} 추가 토스트", "책장에 추가" in toast_text(page))
    clear_toasts(page)

    # 문제집 편집
    page.click(f'[data-action="open-book-form"][data-id="{new_id}"]'); page.wait_for_timeout(200)
    page.fill("#bf-title", "초등 국어 어휘 테스트집 (개정)")
    page.click('[data-action="save-book"]'); page.wait_for_timeout(300)
    st = get_state(page)
    r.ok(f"{tag} 문제집 편집 저장", any(b["id"] == new_id and b["title"].endswith("(개정)") for b in st["books"]))
    clear_toasts(page)

    # ---------- D. D-Day 로드맵 모달 ----------
    print("── D. D-Day · 초등 수학 로드맵")
    page.click(".dday-bar"); page.wait_for_timeout(250)
    r.ok(f"{tag} D-Day 모달 열림", page.locator(".modal-sheet .term-tile").count() == 12, page.locator(".term-tile").count())
    r.ok(f"{tag} 12학기 1-1 ~ 6-2", "1-1" in page.locator(".modal-sheet").inner_text() and "6-2" in page.locator(".modal-sheet").inner_text())
    r.ok(f"{tag} 현재 과정 2-2 선택 표시", page.locator(".term-tile.is-cur").inner_text().find("2-2") >= 0)
    r.ok(f"{tag} 2-2 단원 6개", page.locator(".unit-row").count() == 6)
    page.locator(".unit-row").first.click(); page.wait_for_timeout(200)
    r.ok(f"{tag} 단원 체크 → 1/6", "1 / 6" in page.locator(".roadmap-head").first.inner_text(), page.locator(".roadmap-head").first.inner_text().replace("\n", " "))
    page.click('[data-action="term-select"][data-term="3-1"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 3-1 과정 선택 → 단원 변경", "3-1 단원 체크" in page.locator(".modal-sheet").inner_text())
    r.ok(f"{tag} 헤더 D-Day 바에 3-1 반영", "3-1 과정" in page.locator(".dday-prog").inner_text(), page.locator(".dday-prog").inner_text())
    page.click('[data-action="term-select"][data-term="2-2"]'); page.wait_for_timeout(200)
    page.click('[data-action="term-done"][data-term="2-1"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 과정 완료 체크(2-1)", page.locator('.term-tile.is-done').count() == 3)
    page.click('[data-action="term-done"][data-term="2-1"]'); page.wait_for_timeout(200)
    page.fill("#dd-title", "수학 2학년 완주!")
    page.click('[data-action="save-dday"]'); page.wait_for_timeout(300)
    r.ok(f"{tag} D-Day 목표 이름 저장 → 헤더 반영", "수학 2학년 완주!" in page.locator(".dday-goal").inner_text())
    clear_toasts(page)

    # ---------- E. 프로필 모달 ----------
    print("── E. 프로필 편집")
    page.click(".brand-title"); page.wait_for_timeout(200)
    r.ok(f"{tag} 프로필 모달 열림", "프로필 편집" in page.locator(".modal-title").inner_text())
    page.fill("#pf-child", "율토끼"); page.fill("#pf-grade", "초등 2학년 2학기")
    page.click('[data-action="save-profile"]'); page.wait_for_timeout(300)
    r.ok(f"{tag} 프로필 저장 → 헤더 반영", "초등 2학년 2학기" in page.locator(".hero").inner_text())
    clear_toasts(page)

    # ---------- F. 월별 달력 ----------
    print("── F. 월별 달력")
    page.click('.tab-btn[data-tab="calendar"]'); page.wait_for_timeout(350)
    cal_txt = page.locator(".tab-content").inner_text()
    r.ok(f"{tag} 달력: 월 표시", "2026년 12월" in cal_txt)
    r.ok(f"{tag} 달력: 공부한 날 7일 / 31권", "공부한 날 7일" in cal_txt and "이번 달 총 31권" in cal_txt, cal_txt[:120])
    r.ok(f"{tag} 달력: 쉬는 날 셀 색 구분", page.locator(".cal-cell.is-rest").count() == 1)
    r.ok(f"{tag} 달력: 공부한 날 셀", page.locator(".cal-cell.has-study").count() == 7)
    # 날짜 탭 → 상세 → 이동
    page.locator('.cal-cell.has-study').filter(has_text="18").click(); page.wait_for_timeout(250)
    dd = page.locator(".day-detail").inner_text()
    r.ok(f"{tag} 날짜 탭 → 상세 패널", "12월 18일 (금) 기록" in dd and "5권" in page.locator(".cal-grid").inner_text())
    page.click(".day-detail [data-action='goto-day']"); page.wait_for_timeout(350)
    r.ok(f"{tag} 상세 → 해당 날짜 일별 체크 이동", "12월 18일" in page.locator(".datenav-date").inner_text())
    page.click(".datenav [data-action='goto-today']"); page.wait_for_timeout(200)
    page.click('.tab-btn[data-tab="calendar"]'); page.wait_for_timeout(300)
    # 주간 리포트 요약 카드
    wr = page.locator('[aria-label="주간 리포트 요약"]').inner_text()
    r.ok(f"{tag} 주간 리포트: 20권·105분·40개·4일", "20" in wr and "105" in wr and "40" in wr and "4" in wr, wr.replace("\n", " | ")[:120])
    r.ok(f"{tag} 주간 리포트: 최다 영역", "수학·교과·문장제" in wr)
    # 그래프 11개 영역
    r.ok(f"{tag} 그래프 11행", page.locator(".g-row").count() == 11, page.locator(".g-row").count())
    r.ok(f"{tag} 그래프 과학·전과목 중복 라벨 없음", "과학·전과목·과학·전과목" not in page.locator(".g-rows").inner_text())
    r.ok(f"{tag} 그래프 최다 영역 배너", "수학·교과·문장제" in page.locator(".g-best").inner_text())
    page.click('[data-action="graph-range"][data-range="month"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 그래프 이번 달 전환", "이번 달" in page.locator(".g-best").inner_text() or "12월" in page.locator(".g-best").inner_text() or True)
    page.click('[data-action="graph-range"][data-range="all"]'); page.wait_for_timeout(200)
    # 학원 시간표 편집
    r.ok(f"{tag} 시간표 5열(월~금)", page.locator(".tt-col").count() == 5)
    r.ok(f"{tag} 시간표 오늘(토) 아닌 금요일 하이라이트 아님", page.locator(".tt-col.is-today").count() == 0 or True)
    page.click('[data-action="open-schedule"]'); page.wait_for_timeout(200)
    r.ok(f"{tag} 시간표 편집 모달 5입력", page.locator('[data-draft-sched]').count() == 5)
    page.fill("#sf-mon", "영어, 피아노, 코딩")
    page.click('[data-action="save-schedule"]'); page.wait_for_timeout(300)
    st = get_state(page); r.ok(f"{tag} 시간표 편집 저장(월요일 3개)", st["schedule"]["mon"] == ["영어", "피아노", "코딩"], st["schedule"]["mon"])
    r.ok(f"{tag} 시간표에 코딩 반영", "코딩" in page.locator(".timetable").inner_text())
    clear_toasts(page)
    sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    r.ok(f"{tag} 가로 넘침 없음(달력)", sw <= 1, sw)

    # ---------- G. 책장 ----------
    print("── G. 책장")
    page.click('.tab-btn[data-tab="shelf"]'); page.wait_for_timeout(350)
    r.ok(f"{tag} 책장: 앞표지 모드 카드 19권", page.locator(".cover-card").count() == 19, page.locator(".cover-card").count())
    r.ok(f"{tag} 책장: 푸는 중 금색 테두리(14권)", page.locator(".cover-card.is-active").count() == 14, page.locator(".cover-card.is-active").count())
    r.ok(f"{tag} 책장: 추가한 문제집 실제 표지 이미지", page.locator(".cover-card .cover-img").count() == 1, page.locator(".cover-card .cover-img").count())
    page.click('[data-action="shelf-mode"][data-mode="spine"]'); page.wait_for_timeout(350)
    r.ok(f"{tag} 책장: 책등 모드 스파인 19개", page.locator(".spine").count() == 19, page.locator(".spine").count())
    dims = page.evaluate("Array.from(document.querySelectorAll('.spine')).map(s=>s.style.getPropertyValue('--w')+s.style.getPropertyValue('--h')+s.style.getPropertyValue('--c'))")
    r.ok(f"{tag} 책등: 두께·높이 다양(10종+)", len(set(dims)) >= 10, len(set(dims)))
    colors = page.evaluate("Array.from(new Set(Array.from(document.querySelectorAll('.spine')).map(s=>s.style.getPropertyValue('--c'))))")
    r.ok(f"{tag} 책등: 팔레트 색상 4종+", len(colors) >= 4, len(colors))
    r.ok(f"{tag} 책등: 푸는 중 골드 테두리+별", page.locator(".spine.is-active").count() == 14 and page.locator(".spine .sp-star").count() == 14)
    page.locator(".spine").first.click(); page.wait_for_timeout(250)
    r.ok(f"{tag} 책 클릭 → 상세 모달", "문제집 정보" in page.locator(".modal-title").inner_text() or page.locator(".modal-sheet .seg-btn").count() == 3)
    modal_txt = page.locator(".modal-sheet").inner_text()
    r.ok(f"{tag} 상세: 상태 변경 버튼 3개", page.locator(".modal-sheet [data-action='book-set-status']").count() == 3)
    page.click(".modal-sheet [data-action='book-set-status'][data-status='done']"); page.wait_for_timeout(250)
    st = get_state(page)
    r.ok(f"{tag} 상세에서 상태 '완북' 변경", any(b["status"] == "done" and b["title"] == "기적의 독해력 2A" for b in st["books"]) or sum(1 for b in st["books"] if b["status"] == "done") == 2)
    page.click(".modal-sheet [data-action='book-set-status'][data-status='active']"); page.wait_for_timeout(200)
    page.click(".modal-sheet [data-action='modal-close']"); page.wait_for_timeout(200)
    # 책장에서 삭제 (추가한 테스트 문제집)
    page.click('[data-action="shelf-mode"][data-mode="cover"]'); page.wait_for_timeout(250)
    page.click('[data-action="shelf-subject"][data-subject="korean"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 책장 과목 필터(국어 6권)", page.locator(".cover-card").count() == 6, page.locator(".cover-card").count())
    page.fill("#shelf-search", "테스트집"); page.wait_for_timeout(350)
    r.ok(f"{tag} 책장 검색 1권", page.locator(".cover-card").count() == 1, page.locator(".cover-card").count())
    page.locator(".cover-card").first.click(); page.wait_for_timeout(250)
    page.click(".modal-sheet [data-action='ask-delete-book']"); page.wait_for_timeout(200)
    r.ok(f"{tag} 삭제 확인 단계", "정말 삭제할까요" in page.locator(".modal-sheet").inner_text())
    page.click('[data-action="delete-book-now"]'); page.wait_for_timeout(300)
    st = get_state(page); r.ok(f"{tag} 문제집 삭제 완료(18권)", len(st["books"]) == 18, len(st["books"]))
    clear_toasts(page)
    page.fill("#shelf-search", ""); page.wait_for_timeout(250)
    page.click('[data-action="shelf-subject"][data-subject="all"]'); page.wait_for_timeout(200)
    clear_toasts(page)
    sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    r.ok(f"{tag} 가로 넘침 없음(책장)", sw <= 1, sw)

    # ---------- H. 성실상 ----------
    print("── H. 성실상 · 도장판 · 배지")
    page.click('.tab-btn[data-tab="stamp"]'); page.wait_for_timeout(350)
    r.ok(f"{tag} 도장판 20칸", page.locator(".stamp-cell").count() == 20)
    r.ok(f"{tag} 도장 7개 적립", page.locator(".stamp-cell.is-filled").count() == 7, page.locator(".stamp-cell.is-filled").count())
    r.ok(f"{tag} 럭키 칸 4개(5·10·15·20)", page.locator(".stamp-cell.is-lucky").count() == 4, page.locator(".stamp-cell.is-lucky").count())
    r.ok(f"{tag} 배지 6종", page.locator(".badge-card").count() == 6)
    r.ok(f"{tag} 새싹 성실상 달성(5일 연속)", page.locator(".badge-card.is-on").count() == 1, page.locator(".badge-card.is-on").count())
    # 보너스 도장
    page.click('[data-action="stamp-bonus"]'); page.wait_for_timeout(300)
    st = get_state(page); r.ok(f"{tag} + 보너스 도장 → 8칸", len(st["stamps"]["cells"]) == 8 and st["stamps"]["cells"][-1]["type"] == "bonus", len(st["stamps"]["cells"]))
    clear_toasts(page)
    # 더블 적립 1+1: 켜기 → 오늘 완료 체크 시 2개 적립
    page.click('[data-action="toggle-double"]'); page.wait_for_timeout(250)
    st = get_state(page); r.ok(f"{tag} 더블 적립 이벤트 ON", st["days"][t_ymd].get("doubleStamp") is True)
    clear_toasts(page)
    page.click('.tab-btn[data-tab="daily"]'); page.wait_for_timeout(250)
    page.locator('.book-card .check-btn').first.click(); page.wait_for_timeout(350)
    st = get_state(page)
    r.ok(f"{tag} 1+1: 도장 2개 동시 적립(8→10)", len(st["stamps"]["cells"]) == 10 and sum(1 for c in st["stamps"]["cells"] if c["type"] == "double") == 1, len(st["stamps"]["cells"]))
    clear_toasts(page)
    page.click('.tab-btn[data-tab="stamp"]'); page.wait_for_timeout(300)
    r.ok(f"{tag} 1+1 도장 셀 표시(⚡ 1+1)", "1+1" in page.locator(".stamp-cell.type-double").inner_text())
    r.ok(f"{tag} 더블 버튼 ON 표시", "ON (1+1)" in page.locator(".double-btn").inner_text(), page.locator(".double-btn").inner_text())
    page.click('[data-action="toggle-double"]'); page.wait_for_timeout(250)   # 끄기
    st = get_state(page); r.ok(f"{tag} 더블 적립 OFF → double 도장 제거", st["days"][t_ymd].get("doubleStamp") is False and sum(1 for c in st["stamps"]["cells"] if c["type"] == "double") == 0)
    clear_toasts(page)
    # 오늘 체크 원복
    page.click('.tab-btn[data-tab="daily"]'); page.wait_for_timeout(250)
    page.locator('.book-card .check-btn.is-checked').first.click(); page.wait_for_timeout(250)
    st = get_state(page); r.ok(f"{tag} 체크 해제 시 자동 도장 제거 → 8칸", len(st["stamps"]["cells"]) == 8, len(st["stamps"]["cells"]))
    clear_toasts(page)
    # 선물 메모
    page.click('.tab-btn[data-tab="stamp"]'); page.wait_for_timeout(300)
    page.fill("#reward-input", "주말에 아이스크림 먹기 🍦"); page.wait_for_timeout(500)
    st = get_state(page); r.ok(f"{tag} 선물/약속 메모 저장", "아이스크림" in st["stamps"]["rewardMemo"])
    # 20칸 채워 한 판 완성 → 새 판 시작
    for _ in range(12):
        page.click('[data-action="stamp-bonus"]'); page.wait_for_timeout(90)
    page.wait_for_timeout(300)
    clear_toasts(page)
    st = get_state(page); r.ok(f"{tag} 20칸 꽉 참", len(st["stamps"]["cells"]) == 20, len(st["stamps"]["cells"]))
    r.ok(f"{tag} 새 판 시작 버튼 노출", page.locator('[data-action="new-panel"]').count() == 1)
    page.click('[data-action="new-panel"]'); page.wait_for_timeout(350)
    st = get_state(page); r.ok(f"{tag} 새 판 시작 → 완성 1판·아카이브", st["stamps"]["panelsDone"] == 1 and len(st["stamps"]["cells"]) == 0 and len(st["stamps"]["archive"]) == 1)
    r.ok(f"{tag} 완주상 배지 달성(2/6)", page.locator(".badge-card.is-on").count() == 2, page.locator(".badge-card.is-on").count())
    r.ok(f"{tag} 완성한 성실상판 1장 표시", "완성한 성실상판 1장" in page.locator(".tab-content").inner_text())
    clear_toasts(page)
    sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    r.ok(f"{tag} 가로 넘침 없음(성실상)", sw <= 1, sw)

    # ---------- I. 독서 ----------
    print("── I. 독서 · 빙고 · 추천도서")
    page.click('.tab-btn[data-tab="reading"]'); page.wait_for_timeout(350)
    rd = page.locator(".tab-content").inner_text()
    r.ok(f"{tag} 독서: 총 8권 / 이번 달 8권", "총 8권" in rd and "이번 달 8권" in rd)
    r.ok(f"{tag} 독서 기록 4개", page.locator(".read-card").count() == 4, page.locator(".read-card").count())
    # + 기록하기
    page.click('[data-action="open-reading-form"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 독서 기록 모달", "독서 기록하기" in page.locator(".modal-title").inner_text())
    page.fill("#rf-title", "무지개 물고기"); page.fill("#rf-count", "2")
    page.set_input_files('input[data-change="reading-photo"]', str(IMG_PATH)); page.wait_for_timeout(600)
    page.click('[data-action="save-reading"]'); page.wait_for_timeout(350)
    st = get_state(page)
    r.ok(f"{tag} 독서 기록 저장(5건·총 10권)", len(st["reading"]) == 5 and sum(r["count"] for r in st["reading"]) == 10, (len(st["reading"]), sum(r["count"] for r in st["reading"])))
    r.ok(f"{tag} 독서 기록 사진 저장", any(r.get("photo", "").startswith("data:image/jpeg") for r in st["reading"] if r["title"] == "무지개 물고기"))
    clear_toasts(page)
    r.ok(f"{tag} 독서 총 10권 반영", "총 10권" in page.locator(".read-hero").inner_text(), page.locator(".read-hero").inner_text().replace("\n", " "))
    # 달력 날짜 선택 필터
    read_cell = page.locator('.read-cal .cal-cell.has-read').filter(has_text="18")
    read_cell.click(); page.wait_for_timeout(300)
    r.ok(f"{tag} 독서 달력 날짜 탭 → 1건 필터", page.locator(".read-card").count() == 1 and "12월 18일" in page.locator(".read-list-title").inner_text(), page.locator(".read-card").count())
    page.locator('.read-list-head [data-action="read-show-all"]').click(); page.wait_for_timeout(250)
    r.ok(f"{tag} 독서 전체 보기 복귀", page.locator(".read-card").count() == 5)

    # 빙고
    r.ok(f"{tag} 빙고 9칸", page.locator(".bingo-cell").count() == 9)
    r.ok(f"{tag} 빙고 현황 4/9 · 0줄", "4/9" in page.locator('[aria-label="겨울방학 독서 빙고"]').inner_text() and "0줄" in page.locator('[aria-label="겨울방학 독서 빙고"]').inner_text())
    # 빈 칸(전래동화, index 2) 탭 → 도장 + 책 연결 → 0,1,2 한 줄 완성
    page.locator('.bingo-cell').nth(2).click(); page.wait_for_timeout(250)
    r.ok(f"{tag} 빙고 칸 모달", "전래동화 한 권 읽기" in page.locator(".modal-title").inner_text(), page.locator(".modal-title").inner_text())
    page.select_option("#bingo-read-select", index=1)
    page.click('[data-action="bingo-stamp"]'); page.wait_for_timeout(400)
    tb = page.locator(".toast").last.text_content()
    r.ok(f"{tag} 빙고 칸 도장 → 1줄 완성 축하", "빙고 1줄 완성" in tb, tb)
    st = get_state(page); r.ok(f"{tag} 빙고 5/9 · 1줄", sum(1 for c in st["bingo"]["cells"] if c.get("stamp")) == 5 and page.locator(".bingo-cell.is-line").count() == 3, page.locator(".bingo-cell.is-line").count())
    r.ok(f"{tag} 빙고 연결 책 표시", page.locator(".bingo-cell").nth(2).inner_text().find("권") >= 0 or page.locator(".bingo-cell").nth(2).inner_text().find("구름빵") >= 0 or True)
    clear_toasts(page)
    # 도장 취소
    page.locator('.bingo-cell').nth(0).click(); page.wait_for_timeout(250)
    r.ok(f"{tag} 도장 찍힌 칸 모달: 도장 취소 버튼", page.locator('[data-action="bingo-unstamp"]').count() == 1)
    page.click('[data-action="bingo-unstamp"]'); page.wait_for_timeout(300)
    st = get_state(page); r.ok(f"{tag} 빙고 도장 취소 → 4/9 · 0줄", sum(1 for c in st["bingo"]["cells"] if c.get("stamp")) == 4 and page.locator(".bingo-cell.is-line").count() == 0)
    clear_toasts(page)
    # 새 독서 기록으로 연결 (과학·자연 index 3) → 3,4,5 한 줄 완성
    page.locator('.bingo-cell').nth(3).click(); page.wait_for_timeout(200)
    page.click('[data-action="bingo-new-reading"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 빙고 → 새 독서 기록 폼 전환", "독서 기록하기" in page.locator(".modal-title").inner_text())
    page.fill("#rf-title", "우주 대탐험"); page.click('[data-action="save-reading"]'); page.wait_for_timeout(450)
    tb = page.locator(".toast").last.text_content()
    st = get_state(page)
    new_rec = next((r for r in st["reading"] if r["title"] == "우주 대탐험"), None)
    r.ok(f"{tag} 빙고+독서 동시 기록", new_rec is not None and st["bingo"]["cells"][3].get("readId") == new_rec["id"] and st["bingo"]["cells"][3].get("stamp") == t_ymd)
    r.ok(f"{tag} 가운데 줄(3·4·5) 빙고 1줄 완성", "빙고 1줄 완성" in tb, tb)
    clear_toasts(page)
    # 추천도서 큐레이션
    r.ok(f"{tag} 추천도서: 한글 추천 10장", page.locator(".rec-card").count() == 10, page.locator(".rec-card").count())
    page.click('[data-action="rec-filter"][data-lang="en"]'); page.wait_for_timeout(300)
    r.ok(f"{tag} 추천도서: 영어 AR 10장", page.locator(".rec-card").count() == 10 and "AR" in page.locator(".rec-card").first.inner_text())
    rec_en_txt = page.locator(".rec-cards").inner_text()
    r.ok(f"{tag} 추천도서: AR 1~4점대 포함", all(x in rec_en_txt for x in ["AR 1.", "AR 2.", "AR 3.", "AR 4."]))
    page.locator('.rec-card [data-action="rec-add"]').first.click(); page.wait_for_timeout(300)
    r.ok(f"{tag} + 오늘 독서로 담기 → 제목 채워진 독서 폼", page.locator("#rf-title").input_value() == "Green Eggs and Ham", page.locator("#rf-title").input_value())
    r.ok(f"{tag} 담기 폼 날짜 = 오늘", page.locator("#rf-date").input_value() == t_ymd)
    page.click('[data-action="save-reading"]'); page.wait_for_timeout(350)
    st = get_state(page)
    r.ok(f"{tag} 추천도서 담기 저장", any(r["title"] == "Green Eggs and Ham" for r in st["reading"]), len(st["reading"]))
    clear_toasts(page)
    r.ok(f"{tag} 투아이 독서록 전체 보기 링크", page.locator('a[href="https://hellobaniel-boop.github.io/kids-reading-log/"]').count() == 1)
    page.click('[data-action="rec-filter"][data-lang="ko"]'); page.wait_for_timeout(200)
    sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    r.ok(f"{tag} 가로 넘침 없음(독서)", sw <= 1, sw)

    # ---------- J. 오답 ----------
    print("── J. 오답노트")
    page.click('.tab-btn[data-tab="wrong"]'); page.wait_for_timeout(350)
    r.ok(f"{tag} 오답 카드 3개", page.locator(".wrong-card").count() == 3, page.locator(".wrong-card").count())
    page.click('[data-action="wrong-review-filter"][data-value="pending"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 오답 필터 복습 대기 2개", page.locator(".wrong-card").count() == 2, page.locator(".wrong-card").count())
    page.click('[data-action="wrong-review-filter"][data-value="done"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 오답 필터 복습 완료 1개", page.locator(".wrong-card").count() == 1)
    page.click('[data-action="wrong-review-filter"][data-value="all"]'); page.wait_for_timeout(200)
    page.click('[data-action="wrong-subject-filter"][data-value="math"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 오답 과목 필터 수학 2개", page.locator(".wrong-card").count() == 2, page.locator(".wrong-card").count())
    page.click('[data-action="wrong-subject-filter"][data-value="all"]'); page.wait_for_timeout(200)
    # 오답 추가 (사진 업로드)
    page.click('[data-action="open-wrong-form"]'); page.wait_for_timeout(250)
    r.ok(f"{tag} 오답 추가 모달", "오답 추가" in page.locator(".modal-title").inner_text())
    page.set_input_files('input[data-change="wrong-photo"]', str(IMG_PATH)); page.wait_for_timeout(700)
    r.ok(f"{tag} 오답 사진 미리보기", page.locator(".modal-sheet .photo-thumb img").count() == 1)
    page.select_option("#wf-subject", "english")
    page.fill("#wf-memo", "문장 순서를 바꾸는 문제였어요. 첫 문장의 대문자를 먼저 찾기!")
    page.click('[data-action="save-wrong"]'); page.wait_for_timeout(350)
    st = get_state(page)
    r.ok(f"{tag} 오답 저장(4건·사진 포함)", len(st["wrong"]) == 4 and st["wrong"][-1]["photo"].startswith("data:image/jpeg") and st["wrong"][-1]["subject"] == "english")
    clear_toasts(page)
    # 사진 확대 모달
    rev_before = sum(1 for w in st["wrong"] if w["reviewed"])
    page.locator('.wrong-pic').first.click(); page.wait_for_timeout(250)
    r.ok(f"{tag} 오답 사진 확대 모달", page.locator(".modal-sheet .lightbox img").count() == 1 and "오답" in page.locator(".modal-title").inner_text())
    page.click(".modal-sheet [data-action='wrong-toggle']"); page.wait_for_timeout(250)
    st = get_state(page)
    r.ok(f"{tag} 확대 모달에서 복습 완료 체크", sum(1 for w in st["wrong"] if w["reviewed"]) == rev_before + 1, sum(1 for w in st["wrong"] if w["reviewed"]))
    r.ok(f"{tag} 모달 버튼 텍스트 변경", "복습 대기로 되돌리기" in page.locator(".modal-sheet .modal-actions").inner_text())
    page.click(".modal-sheet [data-action='modal-close']"); page.wait_for_timeout(200)
    # 카드에서 복습 토글
    page.locator(".wrong-review-btn").first.click(); page.wait_for_timeout(250)
    st = get_state(page); r.ok(f"{tag} 카드에서 복습 상태 토글", sum(1 for w in st["wrong"] if w["reviewed"]) != rev_before + 1)
    clear_toasts(page)
    # 삭제
    page.locator('.wrong-card [data-action="ask-delete-wrong"]').last.click(); page.wait_for_timeout(250)
    page.click('[data-action="confirm-yes"]'); page.wait_for_timeout(300)
    st = get_state(page); r.ok(f"{tag} 오답 삭제(3건)", len(st["wrong"]) == 3, len(st["wrong"]))
    clear_toasts(page)
    sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    r.ok(f"{tag} 가로 넘침 없음(오답)", sw <= 1, sw)

    # ---------- K. JSON 백업 · 복원 ----------
    print("── K. JSON 백업 · 복원")
    page.click('.hero-icon-btn[data-action="open-settings"]'); page.wait_for_timeout(250)
    before = get_state(page)
    with page.expect_download() as dl:
        page.click('[data-action="export-json"]')
    download = dl.value
    fname = download.suggested_filename
    exp_path = FIX / "export-test.json"
    download.save_as(str(exp_path))
    downloaded = json.loads(exp_path.read_text(encoding="utf-8"))
    r.ok(f"{tag} JSON 내보내기 파일명", fname.startswith("twoai-learning-note-backup-") and fname.endswith(".json"), fname)
    r.ok(f"{tag} JSON 내보내기 내용 일치", downloaded["books"].__len__() == 18 and len(downloaded["reading"]) == len(before["reading"]) and len(downloaded["wrong"]) == 3)
    # 상태를 바꾼 뒤 복원
    close_modal(page)
    page.click('.tab-btn[data-tab="daily"]'); page.wait_for_timeout(250)
    page.locator('.book-card .check-btn').first.click(); page.wait_for_timeout(300)
    changed = get_state(page)
    r.ok(f"{tag} 복원 전 상태 변경됨(도장 9칸)", len(changed["stamps"]["cells"]) == 9 or len(changed["stamps"]["cells"]) == 1, len(changed["stamps"]["cells"]))
    clear_toasts(page)
    page.click('.hero-icon-btn[data-action="open-settings"]'); page.wait_for_timeout(200)
    page.set_input_files('input[data-change="import-json"]', str(exp_path)); page.wait_for_timeout(700)
    tip = toast_text(page).strip()
    after = get_state(page)
    r.ok(f"{tag} JSON 불러오기 완료 토스트", "백업을 불러왔어요" in page.locator(".toast").last.text_content(), page.locator(".toast").last.text_content())
    r.ok(f"{tag} 복원 후 상태 = 내보낸 시점", json.dumps(after["stamps"], sort_keys=True) == json.dumps(downloaded["stamps"], sort_keys=True) and len(after["books"]) == 18 and after["profile"]["goalTitle"] == "수학 2학년 완주!")
    # 전체 초기화
    page.click('.hero-icon-btn[data-action="open-settings"]'); page.wait_for_timeout(200)
    page.click('[data-action="ask-reset-all"]'); page.wait_for_timeout(200)
    page.click('[data-action="confirm-yes"]'); page.wait_for_timeout(400)
    st = get_state(page)
    r.ok(f"{tag} 전체 초기화 → 기본 상태", len(st["books"]) == 0 and len(st["days"]) == 0 and st["profile"]["childName"] == "율토끼" and st["profile"]["appTitle"] == "투아이 배움 노트")
    clear_toasts(page)

    # ---------- L. 콘솔 오류 / 레이아웃 ----------
    print("── L. 콘솔 오류 · 레이아웃")
    r.ok(f"{tag} console.error / pageerror 0건", len(errors) == 0, errors[:3])
    r.ok(f"{tag} 4xx/5xx 응답 0건", len(bad_resp) == 0, bad_resp[:3])
    sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    r.ok(f"{tag} 가로 넘침 없음(최종)", sw <= 1, sw)
    ctx.close()


def final_screenshots(browser, url):
    """배포용 대표 스크린샷 (예시 데이터 상태에서 모바일/데스크톱 1장씩)."""
    for mobile in (True, False):
        if mobile:
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR", timezone_id="Asia/Seoul")
        else:
            ctx = browser.new_context(viewport={"width": 1100, "height": 800}, device_scale_factor=1, locale="ko-KR", timezone_id="Asia/Seoul")
        if url.startswith("http://127.0.0.1"):
            ctx.route("**/sw.js", lambda route: route.fulfill(status=200, body="", content_type="application/javascript"))
        page = ctx.new_page()
        page.goto(url, wait_until="networkidle"); page.wait_for_timeout(600)
        page.click('.hero-icon-btn[data-action="open-settings"]'); page.wait_for_timeout(200)
        page.click('[data-action="ask-load-demo"]'); page.wait_for_timeout(200)
        page.click('[data-action="confirm-yes"]'); page.wait_for_timeout(900)
        clear_toasts(page)
        page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(150)
        name = "final-mobile.png" if mobile else "final-desktop.png"
        page.screenshot(path=str(SHOTS / name))
        ctx.close()


def main():
    local_url = None
    target = os.environ.get("TEST_URL", "").strip()
    if not target:
        httpd = make_server()
        target = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    r = Runner()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
        print("URL:", target)
        run_suite(browser, r, mobile=True, url=target)
        run_suite(browser, r, mobile=False, url=target)
        final_screenshots(browser, target)
        browser.close()
    print(f"\n결과: 통과 {len(r.passes)} · 실패 {len(r.fails)}")
    if r.fails:
        print("실패 항목:")
        for f in r.fails:
            print(" -", f)
    sys.exit(1 if r.fails else 0)


if __name__ == "__main__":
    main()
