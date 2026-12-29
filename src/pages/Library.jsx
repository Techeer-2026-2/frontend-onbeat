import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, TrainFront, Trash2 } from "lucide-react";
import Button from "../components/common/Button";
import PageHeader from "../components/common/PageHeader";
import Section from "../components/common/Section";
import Tabs from "../components/common/Tabs";
import PlaylistRow from "../components/music/PlaylistRow";
import SongRow from "../components/music/SongRow";
import { useOnBeat } from "../context/OnBeatContext";
import { useDeletePlaylists, usePlaylists } from "../hooks/usePlaylists";
export default function Library() {
  const nav = useNavigate();
  const { favorites, setToast, setModal } = useOnBeat();
  const [tab, setTab] = useState("playlists");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const playlistsQuery = usePlaylists();
  const playlistItems = playlistsQuery.data ?? [];
  const deletePlaylists = useDeletePlaylists();
  const allSelected =
    playlistItems.length > 0 && selectedIds.length === playlistItems.length;
  const toggleSelection = (id) =>
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  const finishSelection = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };
  const toggleAll = () =>
    setSelectedIds(
      allSelected ? [] : playlistItems.map((playlist) => playlist.id),
    );
  const confirmDelete = () => {
    const count = selectedIds.length;
    setModal(null);
    deletePlaylists.mutate(selectedIds, {
      onSuccess: () => {
        finishSelection();
        setToast(`${count}개의 플레이리스트를 삭제했습니다.`);
      },
      onError: () => setToast("플레이리스트를 삭제하지 못했어요."),
    });
  };
  const requestDelete = () => {
    if (!selectedIds.length) return;
    setModal({
      title: "선택한 플레이리스트 삭제",
      content: (
        <div className="confirm">
          <p>
            <strong>{selectedIds.length}개</strong>의 플레이리스트를 삭제할까요?
          </p>
          <small>삭제한 플레이리스트는 되돌릴 수 없습니다.</small>
          <div className="button-row">
            <Button variant="secondary" onClick={() => setModal(null)}>
              취소
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              삭제
            </Button>
          </div>
        </div>
      ),
    });
  };
  const playlistStatus = playlistsQuery.isLoading
    ? "플레이리스트를 불러오는 중..."
    : playlistsQuery.isError
      ? "플레이리스트를 불러오지 못했어요."
      : !playlistItems.length
        ? "아직 만든 플레이리스트가 없어요."
        : "";
  // 가장 최근 통근 플레이리스트는 맨 위에 강조해서 보여준다 (선택 삭제 중에는 다른 목록과 똑같이)
  const featured = selectionMode
    ? null
    : playlistItems
        .filter((p) => p.isCommute)
        .reduce((latest, p) => (!latest || p.id > latest.id ? p : latest), null);
  const changeTab = (next) => {
    setTab(next);
    finishSelection();
  };
  return (
    <div className="page">
      <PageHeader
        title="라이브러리"
        action={
          tab === "playlists" &&
          playlistItems.length > 0 && (
            <button
              className="text-button"
              onClick={
                selectionMode ? finishSelection : () => setSelectionMode(true)
              }
            >
              {selectionMode ? "취소" : "선택"}
            </button>
          )
        }
      />
      <Tabs
        options={[
          ["playlists", "플레이리스트"],
          ["saved", "저장한 음악"],
        ]}
        value={tab}
        onChange={changeTab}
        label="라이브러리 종류"
      />
      {tab === "playlists" ? (
        <>
          {selectionMode && (
            <div className="selection-bar">
              <button className="text-button" onClick={toggleAll}>
                {allSelected ? "전체 해제" : "전체 선택"}
              </button>
              <span>{selectedIds.length}개 선택됨</span>
            </div>
          )}
          {featured && <PlaylistRow playlist={featured} featured />}
          <div>
            {playlistStatus && <p className="empty-state">{playlistStatus}</p>}
            {playlistItems
              .filter((p) => p.id !== featured?.id)
              .map((p) => (
                <PlaylistRow
                  key={p.id}
                  playlist={p}
                  selectionMode={selectionMode}
                  selected={selectedIds.includes(p.id)}
                  onSelectionChange={() => toggleSelection(p.id)}
                />
              ))}
          </div>
          {selectionMode ? (
            <Button
              variant="danger"
              disabled={!selectedIds.length || deletePlaylists.isPending}
              onClick={requestDelete}
            >
              <Trash2 size={18} />
              {deletePlaylists.isPending
                ? "삭제하는 중..."
                : `선택한 플레이리스트 삭제${selectedIds.length ? ` (${selectedIds.length})` : ""}`}
            </Button>
          ) : (
            <Section title="새로 만들기">
              <div className="button-row">
                <Button
                  variant="secondary"
                  onClick={() => nav("/playlist/create")}
                >
                  <Plus size={20} /> 일반
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => nav("/playlist/commute/create")}
                >
                  <TrainFront size={20} /> 통근 맞춤
                </Button>
              </div>
            </Section>
          )}
        </>
      ) : (
        <div>
          {favorites.length > 0 && (
            <p className="list-count">총 {favorites.length}곡</p>
          )}
          {favorites.map((song) => (
            <SongRow key={song.id} song={song} showDuration action="favorite" />
          ))}
          {!favorites.length && (
            <p className="empty-state">
              하트를 눌러 좋아하는 노래를 저장해 보세요.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
