import { useEffect, useRef, useState } from "react";

// 업계 표준(IAB/MRC 디스플레이 광고): 면적 50% 이상이 1초 연속 보이면 노출 1회
const VISIBLE_RATIO = 0.5;
const VISIBLE_DURATION = 1000;

// 이미 노출을 확정한 광고 (앱이 켜져 있는 동안 유지).
// 캐러셀이 다시 그려지거나 한 바퀴 돌아 같은 광고가 다시 보여도 또 보내지 않는다.
// 새로고침이나 조작된 요청은 여기서 못 막으므로 최종 중복 방지는 서버(notificationId 멱등)가 한다.
const confirmedIds = new Set();

// 광고가 "실제로 보였는지" 감지한다. 아래 세 조건이 동시에 1초 이어지면 onImpression 을 한 번 부른다.
// 1. 요소가 화면에 50% 이상 보임 (IntersectionObserver)
// 2. 지금 보이는 슬라이드가 광고임 (active)
// 3. 브라우저 탭이 보이는 상태 (visibilitychange)
// 하나라도 깨지면 타이머를 취소하고, 다시 맞춰지면 처음부터 1초를 센다 (빠르게 스쳐 지나간 건 노출이 아님).
// 반환값: 요소가 화면에 50% 이상 보이는지 (자동 넘김을 멈추는 데 쓴다)
export function useAdImpression(
  targetRef,
  { notificationId, active, onImpression },
) {
  const [isInView, setIsInView] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(
    () => document.visibilityState === "visible",
  );
  // onImpression 은 렌더마다 새로 만들어지므로 ref 에 담아 타이머가 다시 걸리지 않게 한다
  const onImpressionRef = useRef(onImpression);
  useEffect(() => {
    onImpressionRef.current = onImpression;
  }, [onImpression]);

  useEffect(() => {
    const element = targetRef.current;
    if (!element || typeof IntersectionObserver === "undefined")
      return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.intersectionRatio >= VISIBLE_RATIO),
      { threshold: VISIBLE_RATIO },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [targetRef]);

  useEffect(() => {
    const update = () =>
      setIsTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (!notificationId || !active || !isInView || !isTabVisible)
      return undefined;
    if (confirmedIds.has(notificationId)) return undefined;
    // StrictMode 개발 모드에서는 effect 가 두 번 실행되지만, cleanup 이 첫 타이머를 지우므로 한 번만 보낸다
    const timer = window.setTimeout(() => {
      confirmedIds.add(notificationId);
      onImpressionRef.current?.(notificationId);
    }, VISIBLE_DURATION);
    return () => window.clearTimeout(timer);
  }, [notificationId, active, isInView, isTabVisible]);

  return isInView;
}
