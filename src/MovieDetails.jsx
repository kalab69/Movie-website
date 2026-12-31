import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Card from './Card';
import DownloadModal from './DownloadModal';
import Player, { useIsMobile } from './Player';
import useTrailerControls from './useTrailerControls';

const API_KEY = "18fff5e1b57ed556bacc51cd41ead165";

function MovieDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const isMobile = useIsMobile();
    const trailer = useTrailerControls();

    const [movie, setMovie] = useState(null);
    const [trailerKey, setTrailerKey] = useState(null);
    const [logoUrl, setLogoUrl] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isWatching, setIsWatching] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [music, setMusic] = useState(null);

    useEffect(() => {
        let ignore = false;

        const fetchMovieDetails = async () => {
            setIsLoading(true);
            setTrailerKey(null);
            setLogoUrl(null);
            setMusic(null);
            trailer.reset();
            window.scrollTo(0, 0);

            try {
                const response = await fetch(
                    `https://api.themoviedb.org/3/movie/${id}?api_key=${API_KEY}&append_to_response=videos,credits,recommendations,images&include_image_language=en,null`
                );
                const data = await response.json();
                if (ignore) return;

                if (data.success === false) {
                    setMovie(null);
                    return;
                }

                setMovie(data);
                document.title = data.title + ' - Novimovies';

                const officialTrailer = data.videos?.results?.find(
                    video => video.site === "YouTube" && (video.type === "Trailer" || video.type === "Teaser")
                );
                if (officialTrailer) {
                    setTrailerKey(officialTrailer.key);
                }

                const officialLogo = data.images?.logos?.find(l => l.iso_639_1 === 'en') || data.images?.logos?.[0];
                if (officialLogo) {
                    setLogoUrl(`https://image.tmdb.org/t/p/w500${officialLogo.file_path}`);
                }

                setIsLoading(false);

                // Soundtrack is optional: a failure here must not break the page
                try {
                    const musicResponse = await fetch(
                        `https://soundtrackdb.vercel.app/v1/titles/tmdb/${data.id}/music`
                    );
                    const musicData = await musicResponse.json();
                    if (!ignore) setMusic(musicData);
                } catch (musicError) {
                    console.error("Soundtrack lookup failed:", musicError);
                }
            } catch (error) {
                console.error("Failed to fetch movie details:", error);
            } finally {
                if (!ignore) setIsLoading(false);
            }
        };

        fetchMovieDetails();
        return () => { ignore = true; };
    }, [id]);

    // After the player closes, the trailer restarts muted, so reset the buttons to match
    useEffect(() => {
        if (!isWatching) trailer.reset();
    }, [isWatching]);

    function goBack() {
        // Landed here directly (for example from Google)? Go home instead of leaving the site
        if (location.key === 'default') navigate('/');
        else navigate(-1);
    }

    if (isLoading) {
        return <div className="loaderContainer2"><div className="loader2"></div></div>;
    }

    if (!movie) {
        return <div className="mainBody"><h2>Movie not found</h2></div>;
    }

    const recommendedMovies = movie.recommendations?.results
        ?.filter(m => !m.adult)
        ?.slice(0, 10) || [];

    const castList = movie.credits?.cast
        ?.filter(actor => actor.profile_path)
        ?.slice(0, 18) || [];

    const spotifyUrl = music?.music?.find(track => track.platform === "spotify" && track.url)?.url;
    const spotifyIcon = (
        <img src="https://cdn.simpleicons.org/spotify/1DB954" alt="" className="spotifyIcon" />
    );

    if (isWatching) {
        // ↓↓ PASTE YOUR ORIGINAL LINES HERE (the embedUrl line and the `return <Player ... />` line).
        //    I did not change or rewrite them.
    }

    return (
        <div className="movieContainer">
            {/* HERO SECTION */}
            <div className="heroSection">
                <button onClick={goBack} className="backBtn">
                    ⬅ Back
                </button>

                {trailerKey && !isMobile && (
                    <button className="muteToggleBtn" onClick={trailer.toggleMute}>
                        {trailer.isMuted ? "🔇 Unmute" : "🔊 Mute"}
                    </button>
                )}

                {trailerKey && !isMobile ? (
                    <div className="videoBackgroundWrapper">
                        <iframe
                            ref={trailer.frameRef}
                            tabIndex={-1}
                            className="bgVideo"
                            src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${trailerKey}&disablekb=1&modestbranding=1&playsinline=1&iv_load_policy=3&rel=0&enablejsapi=1`}
                            title="Background Trailer"
                            frameBorder="0"
                            allow="autoplay; encrypted-media"
                        ></iframe>
                    </div>
                ) : (
                    <div
                        className="movieBackground"
                        style={{ backgroundImage: `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})` }}
                    />
                )}

                <div className="heroOverlay" />

                <div className="heroContent">
                    {logoUrl ? (
                        <img src={logoUrl} alt={movie.title} className="movieLogoImage" />
                    ) : (
                        <h1 className="heroTitle">{movie.title}</h1>
                    )}

                    <div className="heroMeta">
                        <span>⭐ {movie.vote_average?.toFixed(1)}</span>
                        <span>{movie.release_date?.split("-")[0]}</span>
                        <span>{movie.genres?.map(g => g.name).join("•")}</span>
                    </div>
                    <p className="heroOverview">{movie.overview}</p>
                    <div className="heroButtons">
                        <button className="playNowBtn" onClick={() => {
                            setIsWatching(true);
                        }}>▶ Play</button>

                        {trailerKey && !isMobile && (
                            <button className="downloadBtn" onClick={trailer.togglePause}
                                aria-label={trailer.isPaused ? "Resume trailer" : "Pause trailer"}>
                                {trailer.isPaused ? "▶" : "⏸"}
                            </button>
                        )}

                        <button className="downloadBtn" onClick={() => setIsDownloading(true)}>
                            <img
                                src="https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/download.svg"
                                alt="Download"
                                className="btnIcon"
                            />
                        </button>
                        {spotifyUrl ? (
                            <a className="spotifyBtn" href={spotifyUrl} target="_blank"
                                rel="noopener noreferrer" aria-label="Open Spotify soundtrack">
                                {spotifyIcon}
                            </a>
                        ) : (
                            <button className="spotifyBtn" disabled aria-label="Spotify soundtrack unavailable">
                                {spotifyIcon}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* SCROLLABLE DETAILS BELOW */}
            <div className="scrollableDetails">
                <section className="sectionBlock">
                    <h2>Top Cast</h2>
                    <div className="castScrollContainer">
                        {castList.map(actor => (
                            <div key={actor.id} className="castCard">
                                <img src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`} alt={actor.name} />
                                <p className="actorName">{actor.name}</p>
                                <p className="charName">{actor.character}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {recommendedMovies.length > 0 && (
                    <section className="sectionBlock">
                        <h2>Recommendations</h2>
                        <div className="container">
                            {recommendedMovies.map(recMovie => (
                                <Link key={recMovie.id} to={`/movies/${recMovie.id}`} className="cardLink">
                                    <Card
                                        image={recMovie.poster_path ? `https://image.tmdb.org/t/p/w500${recMovie.poster_path}` : "/placeholder.png"}
                                        title={recMovie.title}
                                        year={recMovie.release_date}
                                        rating={recMovie.vote_average}
                                        details={recMovie.overview}
                                    />
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
            {isDownloading && (
                <DownloadModal
                    mediaType="movie"
                    movieId={id}
                    mediaTitle={movie.title}
                    onClose={() => setIsDownloading(false)}
                />
            )}
        </div>
    );
}

export default MovieDetails;