import { MoreVertical, Play } from "lucide-react";
import { useOnBeat } from "../../context/OnBeatContext";
import {
  useLoadPlaylistSongs,
  usePlaylistDetail,
} from "../../hooks/usePlaylists";
import { durationLabel } from "../../utils/time";

// 정보 창 안의 곡 목록 (열 때 상세 API로 곡을 불러옴)
function PlaylistSongs({ playlist }) {
  const { data, isLoading, isError } = usePlaylistDetail(playlist.id);
  return (
    <>
      <p>{playlist.description}</p>
      <p>
        {playlist.trackCount}곡 · {durationLabel(playlist.totalDurationSec)}
      </p>
      {isLoading && <p className="empty-state">곡 목록을 불러오는 중...</p>}
      {isError && <p className="empty-state">곡 목록을 불러오지 못했어요.</p>}
      {data && (
        <ul className="modal-song-list">
          {data.songs.map((song) => (
            <li key={song.playlistTrackId}>
              {song.title} — {song.artist}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function PlaylistRow({
  playlist,
  selectionMode = false,
  selected = false,
  featured = false, // 통근 플레이리스트를 크게 강조해서 보여줄 때
  onSelectionChange,
}) {
  const { playCollection, setModal, setToast } = useOnBeat();
  const loadSongs = useLoadPlaylistSongs();
  const play = async () => {
    try {
      const songs = await loadSongs(playlist.id);
      if (!songs.length) {
        setToast("플레이리스트에 곡이 없어요.");
        return;
      }
      playCollection(songs);
    } catch {
      setToast("플레이리스트를 불러오지 못했어요.");
    }
  };
  return (
    <div className={`list-row playlist-row ${featured ? "is-featured" : ""}`}>
      {selectionMode && (
        <input
          type="checkbox"
          className="check"
          checked={selected}
          onChange={(event) => onSelectionChange?.(event.target.checked)}
          aria-label={`${playlist.name || "플레이리스트"} 선택`}
        />
      )}
      {!featured && <img className="cover" src={playlist.cover} alt="" />}
      <div className="row-text">
        <strong>{playlist.name}</strong>
        <span>
          {featured && "통근 플레이리스트 · "}
          {playlist.trackCount}곡 · {durationLabel(playlist.totalDurationSec)}
        </span>
      </div>
      <button
        className="icon-button play-button"
        onClick={play}
        aria-label={`${playlist.name || "플레이리스트"} 재생`}
      >
        <Play size={18} fill="currentColor" />
      </button>
      <button
        className="icon-button more-button"
        onClick={() =>
          setModal({
            title: playlist.name,
            content: <PlaylistSongs playlist={playlist} />,
          })
        }
        aria-label="플레이리스트 정보"
      >
        <MoreVertical size={20} />
      </button>
    </div>
  );
}
