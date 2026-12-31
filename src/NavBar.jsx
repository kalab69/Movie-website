import { Link, NavLink, useNavigate, useSearchParams, useLocation } from "react-router-dom"
import { useState, useEffect } from "react"

const GENRES = [
    [10759, "Action & Adventure"], [16, "Animation"], [35, "Comedy"],
    [80, "Crime"], [99, "Documentary"], [18, "Drama"],
    [10751, "Family"], [9648, "Mystery"], [37, "Western"],
];

function Icon({ d }) {
    return (
        <svg className="tabIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d} />
        </svg>
    );
}

function NavBar() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const [panel, setPanel] = useState(null); // "genres", "search" or null

    const onSearchPage = location.pathname === "/search";
    const currentSearchValue = onSearchPage ? (searchParams.get('q') || "") : "";

    // Close the genre panel when the page changes (search stays open while typing)
    useEffect(() => {
        setPanel(open => (open === "search" && onSearchPage ? open : null));
    }, [location.pathname, location.search, onSearchPage]);

    const toggle = name => setPanel(open => (open === name ? null : name));

    function searchMovie(event) {
        const value = event.target.value;
        if (value.trim() === "") {
            navigate("/");
        } else {
            navigate(`/search?q=${encodeURIComponent(value)}`);
        }
    }

    function filterGenre(id) {
        document.activeElement?.blur();
        const basePath = location.pathname.toLowerCase().startsWith("/tv") ? "/tv" : "/movies";
        setPanel(null);
        navigate(`${basePath}?genre=${id}`);
    }

    return (
        <div className="navContainer">
            <nav className="navBar">
                <Link to="/" className="logo">
                    <img src="/icon.png" alt="logo" />
                </Link>
                <NavLink to="/movies" id="movieBtn" className={({ isActive }) => isActive || location.pathname === "/" ? "isActive" : ""}>
                    <Icon d="M4 4h16v16H4zM8 4v16M16 4v16M4 12h16" />
                    Movies
                </NavLink>
                <NavLink to="/tv" id="movieBtn" className={({ isActive }) => isActive ? "isActive" : ""}>
                    <Icon d="M3 7h18v13H3zM8 2l4 5 4-5" />
                    TV Shows
                </NavLink>
                <div className="genreMenu">
                    <button className={`genreBtn ${panel === "genres" ? "selected" : ""}`} onClick={() => toggle("genres")}>
                        <Icon d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
                        Genres
                    </button>
                    <div className={`genres ${panel === "genres" ? "open" : ""}`}>
                        {GENRES.map(([id, name]) => (
                            <button key={id} onClick={() => filterGenre(id)}>{name}</button>
                        ))}
                    </div>
                </div>
                <button className={`searchToggle ${panel === "search" ? "selected" : ""}`} onClick={() => toggle("search")}>
                    <Icon d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4" />
                    Search
                </button>
                <div className={`searchBox ${panel === "search" ? "open" : ""}`}>
                    <img src="/search.png" alt="" />
                    <input
                        type="text"
                        onChange={searchMovie}
                        value={currentSearchValue}
                        placeholder="Search for Movie or Tv ..."
                    />
                </div>
            </nav>
        </div>
    )
}
export default NavBar