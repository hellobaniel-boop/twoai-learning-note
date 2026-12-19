#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""투아이 배움 노트 — 거실 미션 보드 E2E 검증 (headless Chromium, 모바일 390×844)

TEST_URL 환경변수로 실서버를 지정할 수 있어요. 비워 두면 내장 HTTP 서버로 로컬 파일을 검증합니다.
"""
import os, sys, json, threading, http.server, socketserver, functools, time
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"
SHOTS.mkdir(exist_ok=True)
os.environ["LD_LIBRARY_PATH"] = "/workspace/.chromedeps/usr/lib/x86_64-linux-gnu:" + os.environ.get("LD_LIBRARY_PATH", "")

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class ReuseServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

def make_server():
    httpd = ReuseServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

PASS, FAIL = [], []
def ok(name, cond, extra=""):
    (PASS if cond else FAIL).append(name)
    print(("  ✓ " if cond else "  ✗ ") + name + (f"  → {extra}" if (extra != "" and not cond) else ""))

def today_str(page):
    return page.evaluate("(() => { const d = new Date(); const p = n => String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); })()")

def clear_toasts(page):
    page.evaluate("document.querySelectorAll('#toast-root .toast').forEach(e => e.remove())")

def main():
    target = os.environ.get("TEST_URL", "").strip()
    if not target:
        httpd = make_server()
        target = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    tag = os.environ.get("SHOT_TAG", "mission")
    errors = []
    print("URL:", target)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"])
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR", timezone_id="Asia/Seoul")
        if target.startswith("http://127.0.0.1"):
            ctx.route("**/sw.js", lambda route: route.fulfill(status=200, body="", content_type="application/javascript"))
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        page.goto(target, wait_until="networkidle")
        page.evaluate("localStorage.clear()")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(700)

        ok("@twoai_mom 앱 로드 · 버전 1.1.0", page.evaluate("window.__twoaiNote && window.__twoaiNote.version") == "1.1.0", str(page.evaluate("window.__twoaiNote && window.__twoaiNote.version")))

        # 1. 헤더 버튼
        btn = page.locator('.hero-mission-btn')
        ok("헤더에 📺 거실 미션 버튼이 보임", btn.count() == 1 and btn.first.is_visible() and "📺 거실 미션" in btn.first.inner_text())
        sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        ok("헤더 추가 후 모바일 가로 넘침 없음", sw <= 1, f"overflow={sw}px")
        page.screenshot(path=str(SHOTS / f"{tag}-m-01-hero.png"))
        btn.first.click()
        page.wait_for_timeout(450)

        # 2. 보드 열림
        ok("거실 미션 보드가 열림", page.locator('.mission-board.is-open').count() == 1)
        ok("보드 타이틀 '거실 미션 보드'", "거실 미션 보드" in page.locator('.mb-title').inner_text())
        ok("보드에 시계 표시", len(page.locator('#mb-clock').inner_text().strip()) == 5 and ":" in page.locator('#mb-clock').inner_text())
        ok("기본 미션 4개(수학·국어·영어·자유독서)", page.locator('.mb-mission').count() == 4 and "수학 10분 미션" in page.locator('.mb-list').inner_text() and "영어 리딩 미션" in page.locator('.mb-list').inner_text() and "자유독서 15분 미션" in page.locator('.mb-list').inner_text())
        ok("최초 1회 소리 활성화 버튼 표시", page.locator('[data-action="mission-unlock"]').count() == 1)
        ok("소리·음성 토글 버튼 표시", page.locator('[data-action="mission-toggle-sound"]').count() == 1 and page.locator('[data-action="mission-toggle-voice"]').count() == 1)
        ok("미션 테스트 버튼 표시", "🔔 미션 테스트" in page.locator('[data-action="mission-test"]').inner_text())
        ok("보드 모바일 가로 넘침 없음", page.evaluate("document.querySelector('.mission-board').scrollWidth - document.querySelector('.mission-board').clientWidth") <= 1, str(page.evaluate("document.querySelector('.mission-board').scrollWidth - document.querySelector('.mission-board').clientWidth")))

        # 3. 소리 활성화 + 토글
        page.locator('[data-action="mission-unlock"]').click()
        page.wait_for_timeout(300)
        dbg = page.evaluate("window.__twoaiNote.getMissionDebug()")
        ok("소리 활성화 → audioUnlocked & AudioContext 생성", dbg["audioUnlocked"] is True and dbg["audioState"] in ("running", "suspended"), str(dbg))
        ok("소리 활성화 → 음성 안내 1회 말함", len(dbg["spoken"]) >= 1 and "소리를 켰어요" in dbg["spoken"][-1], str(dbg["spoken"]))
        ok("활성화 후 안내 버튼 사라짐", page.locator('[data-action="mission-unlock"]').count() == 0)

        page.locator('[data-action="mission-toggle-sound"]').click(); page.wait_for_timeout(150)
        ok("소리 끄기 → 저장 off", page.evaluate("window.__twoaiNote.getState().mission.sound") is False and "꺼짐" in page.locator('[data-action="mission-toggle-sound"]').inner_text())
        page.locator('[data-action="mission-toggle-sound"]').click(); page.wait_for_timeout(150)
        ok("소리 켜기 → 저장 on", page.evaluate("window.__twoaiNote.getState().mission.sound") is True)
        page.locator('[data-action="mission-toggle-voice"]').click(); page.wait_for_timeout(150)
        ok("음성 끄기 → 저장 off", page.evaluate("window.__twoaiNote.getState().mission.voice") is False)
        page.locator('[data-action="mission-toggle-voice"]').click(); page.wait_for_timeout(150)
        ok("음성 켜기 → 저장 on", page.evaluate("window.__twoaiNote.getState().mission.voice") is True)

        # 4. 미션 테스트 팝업
        page.locator('[data-action="mission-test"]').click()
        page.wait_for_timeout(700)
        ok("🔔 미션 테스트 → 미션 팝업 표시", page.locator('.mission-pop-root.is-open .mp-card').count() == 1)
        pop_text = page.locator('.mp-card').inner_text()
        ok("팝업에 문구 '공부 시작할 시간이에요!'", "공부 시작할 시간이에요!" in pop_text and "오늘의 미션을 확인해 볼까요?" in pop_text)
        ok("팝업에 👋 알았어요! · ⭐ 미션 클리어! 버튼", "👋 알았어요!" in pop_text and "⭐ 미션 클리어!" in pop_text)
        ok("팝업에 첫 번째 미션(수학 10분 미션)이 뜸", "수학 10분 미션" in pop_text, pop_text.replace("\n", " | "))
        dbg = page.evaluate("window.__twoaiNote.getMissionDebug()")
        ok("차임벨 재생됨 (Web Audio)", dbg["chimes"] >= 1, str(dbg))
        ok("음성 안내 문구 말함 (ko-KR)", any("공부 시작할 시간이에요! 오늘의 미션을 확인해 볼까요?" in s for s in dbg["spoken"]), str(dbg["spoken"]))
        ok("팝업 모바일 가로 넘침 없음", page.evaluate("document.querySelector('.mp-card').getBoundingClientRect().right <= window.innerWidth + 1 && document.querySelector('.mp-card').getBoundingClientRect().left >= -1"))
        page.screenshot(path=str(SHOTS / f"{tag}-m-02-popup.png"))

        # 5. 👋 알았어요!
        page.locator('.mp-btn.ok').click()
        page.wait_for_timeout(600)
        ok("👋 알았어요! → 팝업 닫힘", page.locator('.mission-pop-root.is-open').count() == 0)
        ok("👋 알았어요! → 집중 타이머 시작 (10분)", page.evaluate("(() => { const s = window.__twoaiNote.getState(); return s.timer.running === true && s.timer.targetSec === 600; })()"), str(page.evaluate("window.__twoaiNote.getState().timer")))
        ok("👋 알았어요! → 보드에 집중 배너 + ⭐ 미션 클리어! 버튼", page.locator('.mb-focus .mb-btn.clear').count() == 1 and "⭐ 미션 클리어!" in page.locator('.mb-focus .mb-btn.clear').inner_text())
        ok("집중 배너 카운트다운 표시", ":" in page.locator('#mb-focus-time').inner_text())
        page.screenshot(path=str(SHOTS / f"{tag}-m-03-focus.png"))

        # 6. ⭐ 미션 클리어!
        fans_before = page.evaluate("window.__twoaiNote.getMissionDebug().fanfares")
        page.locator('.mb-focus .mb-btn.clear').click()
        page.wait_for_timeout(800)
        t = today_str(page)
        st = page.evaluate("window.__twoaiNote.getState()")
        ok("⭐ 미션 클리어! → 집중 배너 닫힘", page.locator('.mb-focus').count() == 0)
        ok("⭐ 미션 클리어! → 오늘 완료 기록 저장", bool(st["mission"]["done"].get(t, {}).get("ms_math")), json.dumps(st["mission"]["done"], ensure_ascii=False))
        ok("⭐ 미션 클리어! → 성실상 도장 +1 (type mission)", len(st["stamps"]["cells"]) == 1 and st["stamps"]["cells"][0]["type"] == "mission" and st["stamps"]["cells"][0]["date"] == t, json.dumps(st["stamps"]["cells"], ensure_ascii=False))
        ok("⭐ 미션 클리어! → 팡파레 재생됨", page.evaluate("window.__twoaiNote.getMissionDebug().fanfares") == fans_before + 1)
        ok("⭐ 미션 클리어! → 음성 '미션 클리어!'", any("미션 클리어!" in s for s in page.evaluate("window.__twoaiNote.getMissionDebug().spoken")))
        ok("⭐ 미션 클리어! → 카드에 ✓ 클리어 표시", page.locator('.mb-mission.is-done').count() == 1 and "✓ 클리어" in page.locator('.mb-list').inner_text())
        ok("⭐ 미션 클리어! → 보드 별 진행도 1/20", "1 / 20" in page.locator('.mb-stars-head').inner_text(), page.locator('.mb-stars-head').inner_text())
        ls = page.evaluate("JSON.parse(localStorage.getItem('twoaiLearningNote.v1'))")
        ok("localStorage 에 done·stamp 저장", bool(ls["mission"]["done"].get(t, {}).get("ms_math")) and any(c.get("type") == "mission" for c in ls["stamps"]["cells"]))
        ok("⭐ 미션 클리어! → 토스트 표시", "미션 클리어" in page.locator('#toast-root').inner_text())
        page.wait_for_timeout(1600)
        page.screenshot(path=str(SHOTS / f"{tag}-m-04-board-cleared.png"))

        # 7. 미션 추가 / 수정 / ON·OFF / 삭제
        page.locator('[data-action="mission-add"]').click(); page.wait_for_timeout(300)
        ok("＋ 미션 추가 → 추가 모달 열림", page.locator('#mission-form-title').count() == 1)
        page.fill('#mission-form-title', '한자 5분 미션')
        page.fill('#mission-form-time', '21:15')
        page.fill('#mission-form-minutes', '5')
        page.select_option('#mission-form-icon', '🌟')
        page.locator('[data-action="save-mission"]').click(); page.wait_for_timeout(350)
        ok("미션 추가 저장 → 5개", page.locator('.mb-mission').count() == 5 and "한자 5분 미션" in page.locator('.mb-list').inner_text())
        st = page.evaluate("window.__twoaiNote.getState()")
        newm = [m for m in st["mission"]["missions"] if m["title"] == "한자 5분 미션"]
        ok("추가한 미션 값 저장 (21:15 · 5분)", len(newm) == 1 and newm[0]["time"] == "21:15" and newm[0]["minutes"] == 5)
        mid = newm[0]["id"]

        page.locator(f'[data-action="mission-edit"][data-id="{mid}"]').click(); page.wait_for_timeout(300)
        ok("✏️ 수정 → 기존 값 채워진 모달", page.input_value('#mission-form-title') == '한자 5분 미션' and page.input_value('#mission-form-time').startswith('21:15'))
        page.fill('#mission-form-title', '한자 10분 미션')
        page.fill('#mission-form-minutes', '10')
        page.locator('[data-action="save-mission"]').click(); page.wait_for_timeout(350)
        ok("미션 수정 저장", "한자 10분 미션" in page.locator('.mb-list').inner_text() and page.evaluate("window.__twoaiNote.getState().mission.missions.find(m => m.id === '%s').minutes" % mid) == 10)

        page.locator(f'[data-action="mission-toggle"][data-id="{mid}"]').click(); page.wait_for_timeout(250)
        ok("ON/OFF 토글 → OFF", page.evaluate("window.__twoaiNote.getState().mission.missions.find(m => m.id === '%s').on" % mid) is False and page.locator(f'[data-action="mission-toggle"][data-id="{mid}"]').inner_text() == 'OFF')
        page.locator(f'[data-action="mission-toggle"][data-id="{mid}"]').click(); page.wait_for_timeout(250)
        ok("ON/OFF 토글 → 다시 ON", page.evaluate("window.__twoaiNote.getState().mission.missions.find(m => m.id === '%s').on" % mid) is True)

        page.locator(f'[data-action="mission-delete"][data-id="{mid}"]').click(); page.wait_for_timeout(300)
        ok("🗑️ 삭제 → 확인 모달", "한자 10분 미션" in page.locator('.modal-sheet').inner_text())
        page.locator('[data-action="confirm-yes"]').click(); page.wait_for_timeout(350)
        ok("미션 삭제 완료 → 4개", page.locator('.mb-mission').count() == 4 and "한자 10분 미션" not in page.locator('.mb-list').inner_text())

        # 8. 정해진 시각 도래 시 자동 알림 — 국어 미션 시각을 지금 시각으로 바꿔 기다림
        now = datetime.now()
        hhmm = now.strftime("%H:%M")
        page.locator('[data-action="mission-edit"][data-id="ms_korean"]').click(); page.wait_for_timeout(250)
        page.fill('#mission-form-time', hhmm)
        page.locator('[data-action="save-mission"]').click()
        page.wait_for_timeout(1400)
        ok("정해진 시각 도래 → 미션 팝업 자동 표시", page.locator('.mission-pop-root.is-open .mp-card').count() == 1, page.locator('.mp-card').inner_text().replace("\n", " | ") if page.locator('.mp-card').count() else "no popup")
        if page.locator('.mission-pop-root.is-open').count():
            ok("자동 알림 팝업에 국어 10분 미션", "국어 10분 미션" in page.locator('.mp-card').inner_text())
            page.locator('.mp-btn.ok').click(); page.wait_for_timeout(300)
            page.locator('[data-action="mission-focus-stop"]').click(); page.wait_for_timeout(250)
            ok("그만하기 → 집중 배너 닫힘", page.locator('.mb-focus').count() == 0)
        # 같은 분에 다시 울리지 않음
        page.wait_for_timeout(1200)
        ok("같은 날 같은 미션은 한 번만 알림", page.locator('.mission-pop-root.is-open').count() == 0)

        # 9. 성실상 탭 연동 확인
        page.locator('[data-action="close-mission-board"]').click(); page.wait_for_timeout(300)
        ok("✕ 닫기 → 보드 닫힘", page.locator('.mission-board.is-open').count() == 0)
        page.locator('.tab-btn[data-tab="stamp"]').click(); page.wait_for_timeout(400)
        ok("성실상 탭에 미션 도장(🌟 미션) 표시", page.locator('.stamp-cell.type-mission').count() == 1 and "미션" in page.locator('.stamp-cell.type-mission').inner_text(), page.locator('.stamp-cell.type-mission').inner_text() if page.locator('.stamp-cell.type-mission').count() else "")

        # 10. 새로고침 후 데이터 보존
        page.reload(wait_until="networkidle"); page.wait_for_timeout(600)
        st2 = page.evaluate("window.__twoaiNote.getState()")
        ok("새로고침 후 미션 완료·도장 보존", bool(st2["mission"]["done"].get(t, {}).get("ms_math")) and len(st2["stamps"]["cells"]) == 1 and st2["mission"]["missions"][1]["time"] == hhmm)
        ok("새로고침 후 기존 6탭 정상", page.locator('.tab-btn').count() == 6 and page.locator('.hero-stats').count() == 1)
        page.locator('.hero-mission-btn').click(); page.wait_for_timeout(400)
        ok("다시 열어도 완료 상태 유지 (1/4 클리어)", "✓ 클리어" in page.locator('.mb-list').inner_text())
        page.screenshot(path=str(SHOTS / f"{tag}-m-05-board-reopen.png"))
        page.close(); ctx.close()
        browser.close()

    print(f"\n결과: 통과 {len(PASS)} · 실패 {len(FAIL)} · JS 에러 {len(errors)}")
    for e in errors[:12]: print("  ERR:", e)
    if FAIL:
        print("실패 항목:"); [print(" -", f) for f in FAIL]
    sys.exit(1 if (FAIL or errors) else 0)

if __name__ == "__main__":
    main()
