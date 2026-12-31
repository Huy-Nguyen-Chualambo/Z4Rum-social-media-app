"use client";
import { useEffect, useState } from "react";
import {
  backupFilters,
  backupLacks,
  countries,
  genres,
  languages,
  listMovies,
  otherSource,
  PRIMARY_SOURCE,
  primaryOnlyShelves,
  shelves,
  smartSearch,
  sorts,
  yearRanges,
  YEARS_BACK,
  type MovieCard,
  type MovieFilters,
  type MovieSource,
  type ShelfKey,
} from "@/lib/theater/movies";
import { onPageRefresh } from "@/lib/theater/pageCache";
import MovieSearchBox from "./MovieSearchBox";
import PosterImage from "./PosterImage";

type Browse = { shelf: ShelfKey } | { keyword: string };
const thisYear = new Date().getFullYear();
const years = [
  ...Array.from({ length: YEARS_BACK }, (_, i) => {
    const year = String(thisYear - i);
    return [year, year] as const;
  }),
];
const filterMenus: {
  kind: keyof MovieFilters;
  label: string;
  options: readonly (readonly [string, string])[];
  primaryOptions?: readonly (readonly [string, string])[];
  primaryOnly?: boolean;
}[] = [
  { kind: "genre", label: "Thể loại", options: genres },
  { kind: "country", label: "Quốc gia", options: countries },
  { kind: "year", label: "Năm", options: years, primaryOptions: yearRanges },
  { kind: "language", label: "Ngôn ngữ", options: languages, primaryOnly: true },
  { kind: "sort", label: "Sắp xếp", options: sorts, primaryOnly: true },
];
/** Viewers on one line: the source writes "Vietsub + Thuyết Minh + Lồng Tiếng". */
const shortLanguage = (language: string) =>
  language.replace(/Thuyết Minh/gi, "TM").replace(/Lồng Tiếng/gi, "LT");
export const SOURCE_LABEL: Record<MovieSource, string> = {
  phimapi: "Nguồn chính",
  nguonc: "Nguồn dự phòng",
};
export const chip =
  "min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[13px] font-bold sm:min-h-10";
export const chipOn = "bg-orange text-ink";
export const chipOff = "bg-surface text-fg hover:bg-raised";
export const quiet =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-raised px-4 text-sm font-bold hover:bg-line disabled:opacity-50";

/** The catalog: search, shelves and a source the viewer can change. */
export default function MovieBrowser({
  busy = false,
  onPick,
}: {
  busy?: boolean;
  onPick: (card: MovieCard) => void;
}) {
  const [source, setSource] = useState<MovieSource>(PRIMARY_SOURCE);
  const [chosen, setChosen] = useState(false);
  const [browsing, setBrowsing] = useState<Browse>({ shelf: "latest" });
  const [filters, setFilters] = useState<MovieFilters>({});
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [movies, setMovies] = useState<MovieCard[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // An old list on screen turned out to have changed: show the new one.
  useEffect(() => onPageRefresh(() => setAttempt((n) => n + 1)), []);

  useEffect(() => {
    let active = true;
    const request =
      "keyword" in browsing
        ? smartSearch(source, browsing.keyword, page, filters)
        : listMovies(source, browsing.shelf, page, filters);
    request
      .then((result) => {
        if (!active) return;
        setMovies((current) => {
          const known = new Set(current.map((item) => item.slug));
          return page === 1
            ? result.movies
            : [...current, ...result.movies.filter((m) => !known.has(m.slug))];
        });
        setTotalPages(result.totalPages);
        setError("");
        setLoading(false);
      })
      .catch((reason: Error) => {
        if (!active) return;
        // The backup takes over by itself, unless the viewer picked this source.
        if (source === PRIMARY_SOURCE && !chosen) {
          setPage(1);
          setMovies([]);
          setNotice(
            "Nguồn chính đang lỗi hoặc quá chậm nên rạp đã chuyển sang nguồn dự phòng, nguồn này không đồng bộ được khi xem chung. Bấm “Nguồn chính” để thử lại.",
          );
          setSource(otherSource(source));
          return;
        }
        setError(
          reason.name === "TimeoutError"
            ? "Nguồn phim phản hồi quá lâu."
            : reason.message,
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [source, chosen, browsing, filters, page, attempt]);

  const applied =
    source === PRIMARY_SOURCE
      ? filters
      : "keyword" in browsing
        ? {}
        : backupFilters(filters);
  const filtering = Object.values(applied).some(Boolean);
  const narrow = (next: MovieFilters) => {
    setFilters(next);
    // The backup cannot search within a filter, so choosing one replaces the search.
    if (source !== PRIMARY_SOURCE && "keyword" in browsing) {
      setBrowsing({ shelf: "latest" });
      setQuery("");
    }
    setPage(1);
    setMovies([]);
    setError("");
    setLoading(true);
  };
  const browse = (next: Browse) => {
    setBrowsing(next);
    // The backup lists one thing at a time: its shelves and filters replace each other.
    if (source !== PRIMARY_SOURCE && "shelf" in next) setFilters({});
    setPage(1);
    setMovies([]);
    setError("");
    setLoading(true);
  };
  const chooseSource = (next: MovieSource) => {
    if (next === source) return;
    setNotice("");
    setSource(next);
    setChosen(true);
    setPage(1);
    setMovies([]);
    setError("");
    setLoading(true);
  };
  const sourceSwitch = (
    <button
      className={`${quiet} mt-3`}
      onClick={() => chooseSource(otherSource(source))}
    >
      Dùng {SOURCE_LABEL[otherSource(source)].toLowerCase()}
    </button>
  );

  return (
    <div>
      {notice && (
        <p
          role="status"
          className="mb-3 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg"
        >
          {notice}
        </p>
      )}
      <MovieSearchBox
        source={source}
        query={query}
        busy={busy}
        onQuery={setQuery}
        onSearch={(keyword) => browse({ keyword })}
        onPick={onPick}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {shelves
            .filter(
              (shelf) =>
                source === PRIMARY_SOURCE ||
                !primaryOnlyShelves.includes(shelf.key),
            )
            .map((shelf) => {
            const active =
              "shelf" in browsing &&
              browsing.shelf === shelf.key &&
              (source === PRIMARY_SOURCE || !filtering);
            return (
              <button
                key={shelf.key}
                className={`${chip} ${active ? chipOn : chipOff}`}
                aria-pressed={active}
                onClick={() => {
                  setQuery("");
                  browse({ shelf: shelf.key });
                }}
              >
                {shelf.label}
              </button>
            );
          })}
        </div>
        <div
          role="group"
          aria-label="Nguồn phim"
          className="flex shrink-0 gap-1.5 pb-1"
        >
          {(Object.keys(SOURCE_LABEL) as MovieSource[]).map((item) => (
            <button
              key={item}
              className={`${chip} ${item === source ? "bg-line text-white" : chipOff}`}
              aria-pressed={item === source}
              onClick={() => chooseSource(item)}
            >
              {SOURCE_LABEL[item]}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {filterMenus
          .filter((menu) => source === PRIMARY_SOURCE || !menu.primaryOnly)
          // A search has its own order: best title first.
          .filter((menu) => menu.kind !== "sort" || !("keyword" in browsing))
          .map(({ kind, label, options, primaryOptions }) => (
            <select
              key={kind}
              aria-label={label}
              value={applied[kind] ?? ""}
              onChange={(event) => {
                const value = event.target.value || undefined;
                narrow(
                  source === PRIMARY_SOURCE
                    ? { ...filters, [kind]: value }
                    : { [kind]: value },
                );
              }}
              className="h-11 min-w-0 rounded-[16px] bg-surface px-2.5 text-[13px] sm:h-10 text-fg focus:border-brand"
            >
              <option value="">{label}</option>
              {options
                .filter(
                  ([value]) =>
                    source === PRIMARY_SOURCE || !backupLacks.has(value),
                )
                .map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              {source === PRIMARY_SOURCE &&
                primaryOptions?.map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
            </select>
          ))}
        {filtering && (
          <button
            className={`${chip} ${chipOff} min-w-0`}
            onClick={() => narrow({})}
          >
            Xoá lọc
          </button>
        )}
      </div>
      {error ? (
        <div className="mt-6 text-center">
          <p role="alert" className="text-sm text-fg">
            {error}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              className={`${quiet} mt-3`}
              onClick={() => {
                setError("");
                setLoading(true);
                setAttempt(attempt + 1);
              }}
            >
              Thử lại
            </button>
            {sourceSwitch}
          </div>
        </div>
      ) : !loading && !movies.length ? (
        <div className="mt-6 text-center">
          <p className="text-sm text-faint">Không tìm thấy phim phù hợp.</p>
          {sourceSwitch}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(136px,1fr))]">
          {movies.map((card) => (
            <button
              key={card.slug}
              aria-label={`Xem phim ${card.name}`}
              disabled={busy}
              className="group min-w-0 self-start text-left disabled:opacity-60"
              onClick={() => onPick(card)}
            >
              <span className="relative block aspect-[2/3] overflow-hidden rounded-[20px] bg-raised transition-transform duration-500 ease-[var(--spring)] group-hover:-rotate-2 group-hover:scale-105">
                {card.poster && (
                  <PosterImage
                    src={card.poster}
                    className="h-full w-full object-cover"
                  />
                )}
                {card.status && (
                  <span className="absolute left-2 top-2 max-w-[calc(100%-16px)] truncate rounded-full bg-black/80 px-2 py-0.5 text-[11px] text-fg">
                    {card.status}
                  </span>
                )}
                {(card.quality || card.language) && (
                  <span className="absolute bottom-2 left-2 max-w-[calc(100%-16px)] truncate rounded-full bg-black/80 px-2 py-0.5 text-[11px] text-fg">
                    {[card.quality, shortLanguage(card.language ?? "")]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </span>
              <span className="mt-2 line-clamp-2 block text-[13px] font-semibold leading-snug text-fg">
                {card.name}
              </span>
              <span className="block text-xs text-faint">
                {card.year}
                {card.rating ? (
                  <span className="ml-1.5 text-fg">
                    ★ {card.rating.toFixed(1)}
                  </span>
                ) : null}
              </span>
            </button>
          ))}
          {loading &&
            Array.from({ length: 10 }, (_, index) => (
              <div
                key={index}
                aria-hidden
                className="aspect-[2/3] animate-pulse rounded-[20px] bg-raised"
              />
            ))}
        </div>
      )}
      {!loading && !error && movies.length > 0 && page < totalPages && (
        <div className="mt-4 text-center">
          <button
            className={quiet}
            onClick={() => {
              setLoading(true);
              setPage(page + 1);
            }}
          >
            Xem thêm
          </button>
        </div>
      )}
      <p className="mt-4 text-[11px] text-faint">
        Phim do phimapi.com và phim.nguonc.com cung cấp, có thể kèm quảng cáo.
        Z4rum không lưu trữ phim. Phim 18+ đã được ẩn.
      </p>
    </div>
  );
}
