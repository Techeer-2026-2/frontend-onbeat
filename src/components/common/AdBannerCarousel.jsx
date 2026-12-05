import { useEffect, useRef, useState } from "react";
import { homeAdBanners } from "../../data/mockBanners";
import { useMatchedBanner } from "../../hooks/useBanner";
import {
  confirmBannerImpression,
  recordBannerClick,
} from "../../api/banners";
import { useAdImpression } from "../../hooks/useAdImpression";

const SLIDE_DELAY = 4000;
const SWIPE_THRESHOLD = 36;

// banners: 앱 자체 프로모션 배너 (로컬 이미지)
// 서버가 나에게 맞는 광고(/banners/match)를 주면 그 광고를 맨 앞에 두고 프로모션 배너와 함께 넘긴다.
// 광고는 앱 실행당 1개만 받는다 (고도화 계획 4-8 "배너 칸 1개": 받아 올 때마다 노출 기록·예산 차감이 되므로
// 여러 번 불러 슬라이드를 채우면 안 본 광고에도 차감된다). 여러 광고 칸은 백엔드 결정 후에 맞춘다.
export default function AdBannerCarousel({
  banners: promoBanners = homeAdBanners,
}) {
  const { data: adBanner } = useMatchedBanner();
  const banners = adBanner ? [adBanner, ...promoBanners] : promoBanners;
  const [index, setIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const startX = useRef(null);
  const dragged = useRef(false);
  const unlockTimer = useRef(null);
  const viewportRef = useRef(null);
  // 지금 보이는 슬라이드가 광고이고 넘어가는 중이 아닐 때만 "광고가 보이는 중"으로 본다
  // (넘어가는 0.46초 동안은 광고가 반쯤만 걸쳐 있으므로 세지 않는다)
  const current = banners[index];
  const isInView = useAdImpression(viewportRef, {
    notificationId: current?.isAd ? current.notificationId : null,
    active: Boolean(current?.isAd) && !isTransitioning,
    onImpression: (notificationId) =>
      confirmBannerImpression(notificationId).catch(() => {}),
  });
  const changeTo = (next) => {
    if (isTransitioning || !banners.length) return;
    setIsTransitioning(true);
    setIndex((next + banners.length) % banners.length);
    unlockTimer.current = window.setTimeout(
      () => setIsTransitioning(false),
      460,
    );
  };
  // 자동 넘김: 넘어가는 중(isTransitioning)이 끝난 뒤에 다음 타이머를 건다
  // (예전에는 넘어가는 중인 상태를 기억한 채 타이머가 실행돼서 한 번 넘긴 뒤 멈췄음)
  // 배너가 한 장뿐이면 넘길 곳이 없으므로 자동 넘김을 하지 않는다
  // 캐러셀이 화면에 안 보이면 자동 넘김을 멈춘다 (안 보는 사이 광고 차례가 지나가 버리지 않게)
  useEffect(() => {
    if (isTransitioning || banners.length < 2 || !isInView) return undefined;
    const timer = window.setTimeout(() => changeTo(index + 1), SLIDE_DELAY);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- changeTo는 매번 새로 만들어지므로 제외
  }, [index, banners.length, isTransitioning, isInView]);
  useEffect(() => () => window.clearTimeout(unlockTimer.current), []);
  // setPointerCapture 는 쓰지 않는다: 캡처하면 click 이 <a> 가 아니라 viewport 로 가서
  // 배너를 눌러도 링크로 이동하지 않았다. 대신 viewport 밖으로 나가면 스와이프로 마무리한다.
  const begin = (event) => {
    startX.current = event.clientX;
    dragged.current = false;
  };
  const end = (event) => {
    if (startX.current === null) return;
    const distance = event.clientX - startX.current;
    startX.current = null;
    if (Math.abs(distance) > 8) dragged.current = true;
    if (Math.abs(distance) >= SWIPE_THRESHOLD)
      changeTo(index + (distance < 0 ? 1 : -1));
  };
  const clickBanner = (event, banner) => {
    if (dragged.current) {
      event.preventDefault();
      dragged.current = false;
      return;
    }
    if (!banner.link) event.preventDefault(); // 이동할 곳이 없으면 페이지 이동은 막음
    // 광고는 링크가 없어도 누른 것 자체를 클릭으로 기록 (같은 notificationId는 서버가 한 번만 집계)
    if (banner.isAd) recordBannerClick(banner.notificationId).catch(() => {});
  };
  if (!banners.length) return null;
  return (
    <section className="ad-banner-carousel" aria-label="추천 프로모션">
      <div
        className="ad-banner-viewport"
        ref={viewportRef}
        onPointerDown={begin}
        onPointerUp={end}
        onPointerLeave={end}
        onDragStart={(event) => event.preventDefault()}
        onPointerCancel={() => {
          startX.current = null;
        }}
      >
        <div
          className="ad-banner-track"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {banners.map((banner) => (
            <a
              className={`ad-banner-slide ${banner.isAd ? "is-ad" : ""}`}
              key={banner.id}
              href={banner.link || undefined}
              target={banner.isAd && banner.link ? "_blank" : undefined}
              rel={banner.isAd ? "noopener noreferrer sponsored" : undefined}
              onClick={(event) => clickBanner(event, banner)}
              aria-label={
                banner.isAd
                  ? `광고: ${banner.alt}`
                  : banner.link
                    ? banner.alt
                    : `${banner.alt} (연결된 링크 없음)`
              }
            >
              {banner.image ? (
                <>
                  <img src={banner.image} alt={banner.alt} />
                  {/* 서버 광고는 이미지 위에 제목·본문을 얹는다 (OnAd 미리보기와 같은 모습) */}
                  {banner.isAd && banner.title && (
                    <div className="ad-banner-caption">
                      <strong>{banner.title}</strong>
                      {banner.body && <span>{banner.body}</span>}
                    </div>
                  )}
                </>
              ) : (
                <div className="ad-banner-text">
                  <strong>{banner.title}</strong>
                  {banner.body && <span>{banner.body}</span>}
                </div>
              )}
              {banner.isAd && <span className="ad-banner-badge">광고</span>}
            </a>
          ))}
        </div>
      </div>
      {/* 배너가 두 장 이상일 때만 점 표시 */}
      {banners.length > 1 && (
        <div
          className="ad-banner-dots"
          role="tablist"
          aria-label="광고 배너 선택"
        >
          {banners.map((banner, dotIndex) => (
            <button
              key={banner.id}
              type="button"
              className={dotIndex === index ? "active" : ""}
              onClick={() => changeTo(dotIndex)}
              role="tab"
              aria-selected={dotIndex === index}
              aria-label={`${dotIndex + 1}번 배너 보기`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
