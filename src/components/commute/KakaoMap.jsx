import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

const APP_KEY = import.meta.env.VITE_KAKAO_MAP_KEY;
const SDK_URL = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${APP_KEY}&autoload=false`;
// 경로가 없을 때 보여줄 기본 위치 (서울시청)
const DEFAULT_CENTER = { latitude: 37.5666, longitude: 126.9784 };

// 카카오맵 SDK 는 한 번만 불러온다
let sdkPromise = null;
function loadKakaoSdk() {
  if (!APP_KEY) return Promise.reject(new Error("VITE_KAKAO_MAP_KEY 가 없어요"));
  if (window.kakao?.maps?.LatLng) return Promise.resolve(window.kakao);
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SDK_URL;
      script.async = true;
      script.onload = () => window.kakao.maps.load(() => resolve(window.kakao));
      script.onerror = () => {
        sdkPromise = null; // 다음에 다시 시도할 수 있게
        script.remove();
        reject(new Error("카카오맵을 불러오지 못했어요"));
      };
      document.head.appendChild(script);
    });
  }
  return sdkPromise;
}

const hasCoords = (place) =>
  Number.isFinite(place?.latitude) && Number.isFinite(place?.longitude);

// 출발지·도착지를 카카오 지도 위에 표시한다.
// ref 로 zoomIn / zoomOut / reset 을 부를 수 있다 (지도 위 확대·축소 버튼용).
// 키가 없거나 SDK 로딩에 실패하면 onError 를 부른다 (부모가 기존 이미지로 대신 보여준다).
const KakaoMap = forwardRef(function KakaoMap(
  { departure, arrival, onError },
  ref,
) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const overlaysRef = useRef([]);
  const [kakao, setKakao] = useState(null);

  useEffect(() => {
    let cancelled = false;
    loadKakaoSdk()
      .then((loaded) => {
        if (cancelled || !containerRef.current) return;
        const center = new loaded.maps.LatLng(
          DEFAULT_CENTER.latitude,
          DEFAULT_CENTER.longitude,
        );
        mapRef.current = new loaded.maps.Map(containerRef.current, {
          center,
          level: 7,
        });
        setKakao(loaded);
      })
      .catch((error) => {
        if (!cancelled) onError?.(error);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만 지도를 만든다
  }, []);

  const fit = () => {
    const map = mapRef.current;
    if (!kakao || !map) return;
    const points = [departure, arrival].filter(hasCoords);
    if (!points.length) {
      map.setCenter(
        new kakao.maps.LatLng(DEFAULT_CENTER.latitude, DEFAULT_CENTER.longitude),
      );
      map.setLevel(7);
      return;
    }
    if (points.length === 1) {
      map.setCenter(new kakao.maps.LatLng(points[0].latitude, points[0].longitude));
      map.setLevel(4);
      return;
    }
    const bounds = new kakao.maps.LatLngBounds();
    points.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.latitude, p.longitude)));
    map.setBounds(bounds, 40, 40, 40, 40);
  };

  // 출발지·도착지가 바뀌면 마커와 선을 다시 그린다
  useEffect(() => {
    const map = mapRef.current;
    if (!kakao || !map) return;
    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    overlaysRef.current = [];

    const marks = [
      { place: departure, label: "출발", color: "#0878dc" },
      { place: arrival, label: "도착", color: "#e5484d" },
    ].filter(({ place }) => hasCoords(place));

    marks.forEach(({ place, label, color }) => {
      const position = new kakao.maps.LatLng(place.latitude, place.longitude);
      overlaysRef.current.push(new kakao.maps.Marker({ map, position, title: place.placeName }));
      const tag = document.createElement("div");
      tag.className = "kakao-map-tag";
      tag.style.background = color;
      tag.textContent = `${label} · ${place.placeName ?? ""}`;
      overlaysRef.current.push(
        new kakao.maps.CustomOverlay({ map, position, content: tag, yAnchor: 2.4 }),
      );
    });

    if (marks.length === 2) {
      overlaysRef.current.push(
        new kakao.maps.Polyline({
          map,
          path: marks.map(
            ({ place }) => new kakao.maps.LatLng(place.latitude, place.longitude),
          ),
          strokeWeight: 5,
          strokeColor: "#0878dc",
          strokeOpacity: 0.8,
          strokeStyle: "shortdash",
        }),
      );
    }
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fit 은 같은 값을 읽는다
  }, [
    kakao,
    departure?.latitude,
    departure?.longitude,
    arrival?.latitude,
    arrival?.longitude,
  ]);

  // 패널 크기가 바뀌면 지도도 다시 맞춘다
  useEffect(() => {
    const el = containerRef.current;
    if (!kakao || !el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => mapRef.current?.relayout());
    observer.observe(el);
    return () => observer.disconnect();
  }, [kakao]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => mapRef.current?.setLevel(Math.max(1, mapRef.current.getLevel() - 1), { animate: true }),
    zoomOut: () => mapRef.current?.setLevel(Math.min(14, mapRef.current.getLevel() + 1), { animate: true }),
    reset: fit,
  }));

  return <div ref={containerRef} className="kakao-map" />;
});

export default KakaoMap;
