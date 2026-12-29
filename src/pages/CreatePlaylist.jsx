import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import Button from "../components/common/Button";
import PageHeader from "../components/common/PageHeader";
import Section from "../components/common/Section";
import SongRow from "../components/music/SongRow";
import { useOnBeat } from "../context/OnBeatContext";
import { useSearchMusic } from "../hooks/useSearchMusic";
import { useCreatePlaylist } from "../hooks/usePlaylists";
import { PLAYLIST_COVERS } from "../api/mappers";
import { durationLabel, totalTime } from "../utils/time";
export default function CreatePlaylist() {
  const nav = useNavigate();
  const { setToast } = useOnBeat();
  const createPlaylist = useCreatePlaylist();
  const [name, setName] = useState("나만의 플레이리스트"),
    [description, setDescription] = useState(
      "좋아하는 노래들을 모아둔 플레이리스트",
    ),
    [cover, setCover] = useState(PLAYLIST_COVERS[0]),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState([]);
  // 곡 찾기: 음악 검색 API
  const search = useSearchMusic(query.trim());
  const found = search.data ?? [];
  const isSelected = (id) => selected.some((song) => song.id === id);
  const add = (id) => {
    if (isSelected(id)) {
      setSelected((prev) => prev.filter((song) => song.id !== id));
      return;
    }
    const song = found.find((item) => item.id === id);
    if (song) setSelected((prev) => [...prev, song]);
  };
  const remove = (id) =>
    setSelected((prev) => prev.filter((song) => song.id !== id));
  const submit = () => {
    if (!name.trim()) {
      setToast("플레이리스트 이름을 입력해 주세요.");
      return;
    }
    if (!selected.length) {
      setToast("음악을 한 곡 이상 선택해 주세요.");
      return;
    }
    createPlaylist.mutate(
      {
        name: name.trim(),
        description: description.trim(),
        cover,
        songs: selected,
      },
      {
        onSuccess: () => {
          setToast("플레이리스트가 생성되었습니다!");
          nav("/library");
        },
        onError: (error) =>
          setToast(error?.message || "플레이리스트를 만들지 못했어요."),
      },
    );
  };
  const searchStatus = !query.trim()
    ? "추가할 노래나 아티스트를 검색해 주세요."
    : search.isLoading
      ? "검색 중..."
      : search.isError
        ? "검색 결과를 불러오지 못했어요."
        : !found.length
          ? "검색 결과가 없습니다."
          : "";
  return (
    <div className="page">
      <PageHeader title="새 플레이리스트" onBack={() => nav("/library")} />
      <div className="form">
        <div className="cover-picker">
          <img src={cover} alt="선택한 커버" />
          <div role="group" aria-label="커버 선택">
            {PLAYLIST_COVERS.map((img, i) => (
              <button
                key={img}
                className={cover === img ? "selected" : ""}
                aria-pressed={cover === img}
                aria-label={`커버 ${i + 1}`}
                onClick={() => setCover(img)}
              >
                <img src={img} alt="" />
              </button>
            ))}
          </div>
        </div>
        <label className="form-field">
          <span>
            이름 <b className="required">*</b>
          </span>
          <input
            className="input-box"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
          />
        </label>
        <label className="form-field">
          <span>설명 (선택)</span>
          <textarea
            className="input-box"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />
        </label>
      </div>
      <Section title="음악 추가">
        <div className="input-box search-box">
          <Search size={21} aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="노래, 아티스트 검색"
            aria-label="추가할 음악 검색"
          />
        </div>
        <div className="add-song-list">
          {found.map((s) => (
            <SongRow
              key={s.id}
              song={s}
              showDuration
              action="add"
              onAdd={add}
              selected={isSelected(s.id)}
            />
          ))}
          {searchStatus && <p className="empty-state">{searchStatus}</p>}
        </div>
      </Section>
      <Section
        title="선택한 음악"
        action={
          <span className="section-note">
            {selected.length}곡 · {durationLabel(totalTime(selected))}
          </span>
        }
      >
        {selected.map((song, i) => (
          <SongRow
            key={song.id}
            song={song}
            rank={i + 1}
            showDuration
            action="remove"
            onRemove={remove}
          />
        ))}
        {!selected.length && (
          <p className="empty-state">위 목록에서 음악을 추가해 주세요.</p>
        )}
      </Section>
      <Button onClick={submit} disabled={createPlaylist.isPending}>
        {createPlaylist.isPending ? "만드는 중..." : "플레이리스트 만들기"}
      </Button>
    </div>
  );
}
