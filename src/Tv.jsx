import Card from "./Card";
import SliderLoader from "./SliderLoader";
import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { isTv } from './UseTv';

const ImageUrl = `https://image.tmdb.org/t/p/w500`;
const MAX_ITEMS = isTv ? 200 : Infinity;

function Tv() {
  const [searchParams] = useSearchParams();
  const genreId = searchParams.get("genre");

  const [results, setResults] = useState([]);
  const [count, setCount] = useState(1);
  const observerTarget = useRef(null);
  const [isLoading, setIsLoading] = useState(false);

  const genreQuery = genreId ? `with_genres=${genreId}&` : "";
  const Api_URL = `https://api.themoviedb.org/3/discover/tv?${genreQuery}api_key=18fff5e1b57ed556bacc51cd41ead165&include_adult=false&page=${count}`;

  useEffect(() => {
    setCount(1);
    setResults([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.title = "Tvs" + " - Novimovies";
  }, [genreId]);

  useEffect(() => {
    const fetchTv = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(Api_URL);
        const data = await response.json();

        setResults((prevResults) => {
          // Create a Set of existing movie IDs to check for duplicates
          const existingIds = new Set(prevResults.map((movie) => movie.id));

          // Only keep new movies that aren't already in the list
          const uniqueNewMovies = (data.results || []).filter(
            (movie) => !existingIds.has(movie.id),
          );

          return [...prevResults, ...uniqueNewMovies];
        });
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTv();
  }, [count, genreId]);

  useEffect(() => {
    const observer = new IntersectionObserver(
        (entries) => {
            if (entries[0].isIntersecting && !isLoading && results.length < MAX_ITEMS) {
                setCount(prevCount => prevCount + 1);
            }
        },
        { rootMargin: "300px" }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => { if (observerTarget.current) observer.unobserve(observerTarget.current); };
}, [isLoading, results.length]);

  return (
    <div className="mainBody">
      <SliderLoader type={"tv"} />
      <div className="container">
        {results
          .filter((tv) => tv.poster_path)
          .map((tv) => (
            <Link
              key={tv.id}
              to={`/tv/${tv.id}`}
              className="cardLink"
            >
              <Card
                image={ImageUrl + tv.poster_path}
                title={tv.name}
                year={tv.first_air_date}
                rating={tv.vote_average}
                details={tv.overview}
              />
            </Link>
          ))}
      </div>

      <div ref={observerTarget} style={{ height: "20px", margin: "20px" }}>
        {isLoading && (
          <div className="loaderContaner">
            <div className="loader"></div>
          </div>
        )}
      </div>
    </div>
  );
}
export default Tv;
