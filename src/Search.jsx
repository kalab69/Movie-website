import Card from './Card'
import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

const ImageUrl = `https://image.tmdb.org/t/p/w500`;
const SearchUrl = `https://api.themoviedb.org/3/search/multi?api_key=18fff5e1b57ed556bacc51cd41ead165&query=`;

function Search() {
    const [searchResults, setSearchResults] = useState([]);
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const search = searchParams.get('q') || "";

    useEffect(() => {
        document.title = 'Search - Novimovies';
        if (!search.trim()) {
            navigate('/');
        }
    }, [navigate, search]);

    useEffect(() => {
        if (!search.trim()) {
            setSearchResults([]);
            return;
        }

        fetch(`${SearchUrl}${encodeURIComponent(search)}`)
            .then(response => response.json())
            .then(data => setSearchResults(data.results || []))
            .catch(error => console.error(error));

    }, [search]);

    return (
        <>
            {searchResults.length === 0 ? (
                <h1 className="noResults">Could not find Movie / Tv Show "{search}"</h1>
            ) : (
                <div className="container">
                    {searchResults
                        .filter(item => item.poster_path && (item.media_type === "movie" || item.media_type === "tv"))
                        .map(item => (
                            <Link
                                key={`${item.media_type}-${item.id}`}
                                to={item.media_type === "movie" ? `/movies/${item.id}` : `/tv/${item.id}`}
                                className="cardLink"
                            >
                                <Card
                                    image={ImageUrl + item.poster_path}
                                    title={item.media_type === "movie" ? item.title : item.name}
                                    year={item.media_type === "movie" ? item.release_date : item.first_air_date}
                                    rating={item.vote_average}
                                    details={item.overview}
                                />
                            </Link>
                        ))}
                </div>
            )}
        </>
    )
}
export default Search