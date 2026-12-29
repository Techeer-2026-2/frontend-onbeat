import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Library,
  MapPin,
  TrainFront,
  LogOut,
  ChevronRight,
} from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import ProfileEditModal from "../components/my/ProfileEditModal";
import { useOnBeat } from "../context/OnBeatContext";
import { usePlaylists } from "../hooks/usePlaylists";
import { useMainCommuteProfile } from "../hooks/useCommute";
import { useMe } from "../hooks/useMe";
import { useAuthActions, useSession } from "../hooks/useAuth";
import {
  AGE_GROUP_OPTIONS,
  GENDER_OPTIONS,
  labelOf,
} from "../data/profileOptions";
export default function MyPage() {
  const nav = useNavigate();
  const { favorites } = useOnBeat();
  const { data: playlists = [] } = usePlaylists();
  const { profile } = useMainCommuteProfile();
  const { data: me, isLoading: isMeLoading, isError: isMeError } = useMe();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const session = useSession();
  const { logout } = useAuthActions();
  const handleLogout = async () => {
    await logout();
    nav("/login", { replace: true });
  };
  // 연령대·성별 중 있는 것만 "20대 · 여성"처럼 이어 붙인다
  const demographics = [
    labelOf(AGE_GROUP_OPTIONS, me?.ageGroup),
    labelOf(GENDER_OPTIONS, me?.gender),
  ]
    .filter(Boolean)
    .join(" · ");
  const menus = [
    [Library, "내 라이브러리", () => nav("/library")],
    [
      TrainFront,
      "통근 플레이리스트 만들기",
      () => nav("/playlist/commute/create"),
    ],
    [MapPin, "나의 통근 경로", () => nav("/map")],
  ];
  return (
    <div className="page">
      <PageHeader title="마이페이지" />
      <div className="profile">
        <span className="profile-avatar">
          <UserRound size={30} aria-hidden="true" />
        </span>
        <div className="row-text">
          <strong>
            {isMeLoading ? "불러오는 중..." : me?.nickname || "OnBeat 사용자"}
          </strong>
          {demographics && <span>{demographics}</span>}
        </div>
        {me && (
          <button className="text-button" onClick={() => setIsEditOpen(true)}>
            정보 수정
          </button>
        )}
      </div>
      {isMeError && <p className="form-note">내 정보를 불러오지 못했어요.</p>}
      {me && !me.ageGroup && (
        <p className="form-note">연령대를 입력하면 맞춤 광고를 받을 수 있어요.</p>
      )}
      <div className="stats">
        <div>
          <strong>{playlists.length}</strong>
          <span>플레이리스트</span>
        </div>
        <div>
          <strong>{favorites.length}</strong>
          <span>저장한 음악</span>
        </div>
        <div>
          <strong>
            {profile?.averageMinutes != null
              ? `${profile.averageMinutes}분`
              : "-"}
          </strong>
          <span>통근 시간</span>
        </div>
      </div>
      <div className="menu-list">
        {menus.map(([Icon, label, open]) => (
          <button key={label} onClick={open}>
            <Icon size={21} aria-hidden="true" />
            <span>{label}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        ))}
        {session && (
          <button onClick={handleLogout}>
            <LogOut size={21} aria-hidden="true" />
            <span>로그아웃</span>
          </button>
        )}
      </div>
      {isEditOpen && me && (
        <ProfileEditModal me={me} onClose={() => setIsEditOpen(false)} />
      )}
    </div>
  );
}
