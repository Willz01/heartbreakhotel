import React, {useEffect, useState, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Analytics} from '@vercel/analytics/react';
import {
    Heart,
    Bookmark,
    MessageCircle,
    ThumbsUp,
    ThumbsDown,
    X,
    Plus,
    Menu,
    Scale,
    Sparkles,
    Ghost,
    LogOut,
    Moon,
    Sun,
    Flag,
    Share2
} from 'lucide-react';
import {
    createUserWithEmailAndPassword,
    EmailAuthProvider,
    linkWithCredential,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    updateProfile,
    onAuthStateChanged,
    signOut,
    type User
} from 'firebase/auth';
import {
    collection,
    doc,
    onSnapshot,
    setDoc,
    addDoc,
    query,
    where,
    getDoc,
    getCountFromServer,
    serverTimestamp
} from 'firebase/firestore';
import {auth, db, configured} from './firebase';
import './style.css';
import {LoveResultCard} from './LoveResultCard';
import {dimensions} from './lovometer-model';
import {starterAuthor} from './starter-authors';
import {useOnlinePresence} from './useOnlinePresence';
import {ensureSession} from './auth-session';
import {profilePath, storyPath, readShareRoute, shareUrl} from './share-links';
import {ProfileEditor, DeleteAccountPanel, PublicProfilePanel} from './ProfilePanels';
import {publishOwnProfile} from './account';
import {useAuthorProfiles} from './useAuthorProfiles';
import {useVotes} from './useVotes';
import {useTheme} from './useTheme';
import {reportUserError, UserInputError} from './user-errors';
import {watchStories, saveReply, type Story, type Reply} from './community';

const seed: Story[] = [{
    id: 'demo-1',
    title: 'He said he needed space. Apparently, her name was Space.',
    body: 'Three years together. A shared Netflix account. A plant named Kevin. And all I got was “I need to find myself.” Found him in her Instagram story instead. Anyway, I kept Kevin. 🌱',
    author: 'emotionally.unavailable',
    uid: 'starter-emotional',
    tag: 'The audacity',
    score: 0,
    votes: {},
    comments: [{
        id: 'r1',
        body: 'Kevin deserves a stable home. You made the right call.',
        author: 'certified.overthinker',
        uid: 'starter-overthinker'
    }],
    demo: true
}, {
    id: 'demo-2',
    title: 'I finally deleted the screenshots.',
    body: 'Not the photos. Not yet. But the screenshots of the conversations I kept rereading to see where it went wrong. Tiny win. Huge feelings.',
    author: 'peachy.again',
    uid: 'starter-peachy',
    tag: 'Healing era',
    score: 0,
    votes: {},
    comments: [{id: 'r2', body: 'Tiny wins count. Proud of you, stranger.', author: 'soft.heart', uid: 'starter-soft'}],
    demo: true
}, {
    id: 'demo-3',
    title: 'Is liking your ex’s story a federal crime?',
    body: 'Asking for a friend. The friend is me. It was from 2022. I would like to enter witness protection immediately.',
    author: 'delulu.deluxe',
    uid: 'starter-delulu',
    tag: 'It’s complicated',
    score: 0,
    votes: {},
    comments: [],
    demo: true
}, {
    id: 'demo-4',
    title: 'Plot twist: the love of my life is my life.',
    body: 'Took myself to dinner. Ordered dessert. Didn’t have to explain why I was quiet. Starting to think being alone and being lonely are very different things.',
    author: 'main.character',
    uid: 'starter-main',
    tag: 'Self-love club',
    score: 0,
    votes: {},
    comments: [],
    demo: true
}];
const tiers = ['Newbie Lover', 'Feelings Regular', 'Heartbreak Veteran', 'Healing Hero', 'Love Legend'];

function Avatar({n = 0, size = 42}: { n?: number; size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`HBH avatar ${n + 1}`} role="img">
        <rect x="3" y="3" width="74" height="74" rx="25"
              fill={['#ffc5a7', '#c6afff', '#dded91', '#f6a9cd', '#ffdb78'][n % 5]} stroke="#282031" strokeWidth="3"/>
        {n % 2 === 0 ?
            <path d="M22 30 Q16 14 29 18 L39 26 Q56 10 60 26 Q67 42 39 61 Q12 43 22 30" fill="#8251df" stroke="#282031"
                  strokeWidth="2.5"/> :
            <path d="M20 53 V35 Q20 16 40 16 Q60 16 60 35 V58 L50 51 L40 58 L30 51Z" fill="#fff7ed" stroke="#282031"
                  strokeWidth="2.5"/>}
        <circle cx="31" cy="35" r="3"/>
        <circle cx="48" cy="35" r="3"/>
        <path d="M33 44 Q40 51 47 44" fill="none" stroke="#282031" strokeWidth="3" strokeLinecap="round"/>
    </svg>
}

function Badge({level = 0}: { level?: number }) {
    return <svg className="badge" viewBox="0 0 30 32" role="img" aria-label={tiers[level]}><title>{tiers[level]}</title>
        <path d="M5 3 H25 V19 L15 29 L5 19Z" fill={['#e1d3ff', '#ffc6a5', '#ffc94a', '#b2d8ab', '#bfa0ff'][level]}
              stroke="currentColor" strokeWidth="2"/>
        <path d="m15 7 2 5 5 1-4 4 1 5-4-3-4 3 1-5-4-4 5-1Z" fill="#7544d5"/>
    </svg>
}

function BrokenHeart() {
    return <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M14 7C7-2-5 10 5 19l9 8-3-10 6-5Z" fill="#ffc4a5"/>
        <path d="M19 5C28-2 38 11 27 21l-9 7 3-12-5-5Z" fill="#ffc4a5"/>
    </svg>
}

function BrandMark() {
    return <span className="brand-icon" aria-hidden="true">h<BrokenHeart/>h</span>
}

function useStored<T, >(key: string, initial: T) {
    const [v, set] = useState<T>(() => {
        try {
            return JSON.parse(localStorage.getItem(key) || 'null') ?? initial
        } catch {
            return initial
        }
    });
    useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [v, key]);
    return [v, set] as const
}

function App() {
    const {theme,toggleTheme}=useTheme();
    const [route, setRoute] = useState(() => readShareRoute(new URL(window.location.href)));
    const [sharedResolved, setSharedResolved] = useState(false);
    const [profileName, setProfileName] = useState('');
    const [bio, setBio] = useState('');
    const [accountDeleting, setAccountDeleting] = useState(false);
    const [shareTarget, setShareTarget] = useState<{ url: string; title: string } | null>(null);
    const lastScrolled = useRef('');
    const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (noticeTimer.current) clearTimeout(noticeTimer.current)
    }, []);
    const onlinePresence = useOnlinePresence();
    const [stories, setStories] = useState<Story[]>(seed);
    const [saved, setSaved] = useStored<string[]>('hbh-saved', []);
    const [guest] = useStored('hbh-guest', crypto.randomUUID());
    const [user, setUser] = useState<User | null>(null);
    const [activity, setActivity] = useState({posts: 0, replies: 0});
    const [connection, setConnection] = useState<'connecting' | 'ready' | 'error'>('connecting');
    const [section, setSection] = useState('Lobby');
    const [filter, setFilter] = useState('All feelings');
    const [modal, setModal] = useState('');
    const [opened, setOpened] = useState('');
    const [notice, setNotice] = useState('');
    const [sort, setSort] = useState('Popular');
    const [avatar, setAvatar] = useStored('hbh-avatar', 0);
    const [menu, setMenu] = useState(false);
    const [replyTo, setReplyTo] = useState('');
    const [authMode, setAuthMode] = useState('register');
    const [busy, setBusy] = useState(false);
    const [love, setLove] = useState<null | { a: string; b: string; values: number[] }>(null);
    const uid = user?.uid || guest;
    const name = profileName || user?.displayName || (user?.isAnonymous ? 'resident.ghost' : 'wandering.ghost');
    const {vote, renderStories, isVoting} = useVotes(stories, user?.uid, toast);
    const authors = useAuthorProfiles(stories.flatMap(story => [story.uid, ...story.comments.map(comment => comment.uid)]));
    const authorName = (id: string, fallback: string) => id === user?.uid ? name : (authors[id]?.name || starterAuthor(id)?.name || fallback);
    const authorAvatar = (id: string, fallback = 0) => id === user?.uid ? avatar : (authors[id]?.avatar ?? starterAuthor(id)?.avatar ?? fallback);
    const posts = activity.posts;
    const replies = activity.replies;
    const days = user ? Math.floor((Date.now() - Date.parse(user.metadata.creationTime || new Date().toISOString())) / 86400000) : 0;
    const points = posts * 20 + replies * 5 + days;
    const level = points >= 1000 ? 4 : points >= 400 ? 3 : points >= 150 ? 2 : points >= 40 ? 1 : 0;
    useEffect(() => onAuthStateChanged(auth, setUser), []);
    const focusedStoryId = route.kind === 'story' ? route.storyId : '';
    useEffect(() => {
        setSharedResolved(false);
        return watchStories((live, resolved, error) => {
            setStories(live);
            setSharedResolved(Boolean(resolved));
            setConnection(error ? 'error' : 'ready')
        }, error => {
            setConnection('error');
            toast(reportUserError(error, 'load'))
        }, seed, focusedStoryId);
    }, [focusedStoryId]);
    useEffect(() => {
        const back = () => setRoute(readShareRoute(new URL(window.location.href)));
        window.addEventListener('popstate', back);
        return () => window.removeEventListener('popstate', back)
    }, []);
    useEffect(() => {
        lastScrolled.current = '';
        if (route.kind === 'profile') setModal('public-profile');
        else if (route.kind === 'story') {
            setModal('');
            setSection('Stories');
            setFilter('All feelings');
            setOpened(route.storyId)
        } else setModal(previous => previous === 'public-profile' ? '' : previous);
    }, [route]);
    useEffect(() => {
        if (route.kind !== 'story') return;
        const key = route.storyId + ':' + (route.commentId || '');
        if (lastScrolled.current === key) return;
        const node = document.getElementById(route.commentId ? 'comment-' + route.commentId : 'story-' + route.storyId);
        if (node) {
            lastScrolled.current = key;
            requestAnimationFrame(() => node.scrollIntoView({
                block: 'center',
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
            }))
        }
    }, [route, stories, opened]);
    useEffect(() => {
        setActivity({posts: 0, replies: 0});
        if (!user || user.isAnonymous) return;
        let active = true;
        Promise.all([getCountFromServer(query(collection(db, 'stories'), where('uid', '==', user.uid))), getCountFromServer(query(collection(db, 'comments'), where('uid', '==', user.uid)))]).then(([p, r]) => {
            if (active) setActivity({posts: p.data().count, replies: r.data().count})
        }).catch(() => {
        });
        return () => {
            active = false
        }
    }, [user?.uid, user?.isAnonymous, stories.map(s => s.id + ':' + s.comments.length).join(',')]);
    useEffect(() => {
        setSaved([]);
        setProfileName('');
        setBio('');
        if (!user || user.isAnonymous) return;
        void getDoc(doc(db, 'accountDeletions', user.uid)).then(snapshot => {
            if (snapshot.exists()) {
                setModal('delete-account');
                setNotice('Account deletion was interrupted. Confirm to finish removing your account.')
            }
        }).catch(() => {
        });
        return onSnapshot(doc(db, 'profiles', user.uid), s => {
            if (s.exists()) {
                setSaved(s.data().saved || []);
                setAvatar(s.data().avatar || 0);
                setProfileName(s.data().name || '');
                setBio(s.data().bio || '');
                void publishOwnProfile(user).catch(() => {
                })
            }
        }, error => toast(reportUserError(error, 'load-profile')))
    }, [user?.uid, user?.isAnonymous]);

    function toast(s: string) {
        if (noticeTimer.current) clearTimeout(noticeTimer.current);
        setNotice(s);
        noticeTimer.current = setTimeout(() => {
            setNotice('');
            noticeTimer.current = null
        }, 6000);
    }

    function navigate(path: string) {
        window.history.pushState(null, '', path);
        setRoute(readShareRoute(new URL(window.location.href)))
    }

    function openProfile(id: string) {
        navigate(profilePath(id))
    }

    function closeModal() {
        if (accountDeleting) return;
        if (route.kind === 'profile') navigate('/');
        setModal('')
    }

    async function share(path: string, title: string) {
        const url = new URL(path, window.location.origin).href;
        const result = await shareUrl(url, title);
        if (result === 'copied') toast('Link copied.');
        if (result === 'manual') {
            setShareTarget({url, title});
            setModal('share')
        }
    }

    async function identity() {
        return (await ensureSession()).uid
    }

    async function bookmark(id: string) {
        const next = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
        if (next.length > 500) {
            toast('Your saved list is full. Remove a story first.');
            return
        }
        const previous = saved;
        setSaved(next);
        if (user && !user.isAnonymous) {
            try {
                await setDoc(doc(db, 'profiles', user.uid), {saved: next}, {merge: true})
            } catch (error) {
                setSaved(previous);
                toast(reportUserError(error, 'bookmark'))
            }
        }
    }

    async function submitStory(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setBusy(true);
        try {
            const f = new FormData(e.currentTarget);
            const id = await identity();
            const s: Story = {
                id: crypto.randomUUID(),
                title: String(f.get('title')).trim(),
                body: String(f.get('body')).trim(),
                tag: String(f.get('tag')),
                author: name,
                uid: id,
                score: 0,
                votes: {},
                comments: []
            };
            if (!s.title || !s.body) return;
            if (db) await setDoc(doc(db, 'stories', s.id), {
                ...s,
                createdAt: serverTimestamp()
            }); else setStories(old => [s, ...old]);
            setModal('');
            toast(configured ? 'Your story has checked in.' : 'Story saved on this browser. Live community is not connected yet.')
        } catch (error) {
            toast(reportUserError(error, 'story'))
        } finally {
            setBusy(false)
        }
    }

    async function submitAuth(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!auth) {
            toast('Sign-in is temporarily unavailable. Please try again later.');
            return
        }
        setBusy(true);
        try {
            const f = new FormData(e.currentTarget);
            const email = String(f.get('email')).trim();
            const password = String(f.get('password'));
            const displayName = String(f.get('name') || '').trim();
            if (authMode === 'register' && !displayName) throw new UserInputError('Please enter a display name.');
            const result = authMode === 'register' ? (auth.currentUser?.isAnonymous ? await linkWithCredential(auth.currentUser, EmailAuthProvider.credential(email, password)) : await createUserWithEmailAndPassword(auth, email, password)) : await signInWithEmailAndPassword(auth, email, password);
            if ((await getDoc(doc(db, 'accountDeletions', result.user.uid))).exists()) {
                setUser(auth.currentUser);
                setModal('delete-account');
                toast('Confirm to finish deleting your account.');
                return;
            }
            if (authMode === 'register') {
                await updateProfile(result.user, {displayName});
                if (db) await setDoc(doc(db, 'profiles', result.user.uid), {
                    name: displayName,
                    avatar,
                    saved,
                    createdAt: serverTimestamp()
                }, {merge: true})
            } else if (!(await getDoc(doc(db, 'profiles', result.user.uid))).exists()) {
                await setDoc(doc(db, 'profiles', result.user.uid), {
                    name: result.user.displayName || 'hotel.guest',
                    avatar: 0,
                    saved: [],
                    createdAt: serverTimestamp()
                })
            }
            await publishOwnProfile(result.user);
            setUser(auth.currentUser);
            setModal('');
            toast('Welcome to your healing era.')
        } catch (e) {
            toast(reportUserError(e, authMode === 'register' ? 'register' : 'sign-in'))
        } finally {
            setBusy(false)
        }
    }

    const tags = ['All feelings', 'The audacity', 'Healing era', 'It’s complicated', 'Self-love club'];
    const visible = renderStories.filter(s => (route.kind !== 'story' || section !== 'Stories' || s.id === route.storyId) && (section !== 'Saved stories' || saved.includes(s.id)) && (section !== 'Relationship court' || s.tag === 'The audacity') && (section !== 'Does the pain ever end?' || s.tag === 'Healing era' || s.tag === 'Self-love club') && (filter === 'All feelings' || s.tag === filter)).sort((a, b) => sort === 'Popular' ? (b.score + Object.values(b.votes).reduce((a, b) => a + b, 0)) - (a.score + Object.values(a.votes).reduce((a, b) => a + b, 0)) : 0);
    return <>
        <header><a className="brand" href="/" onClick={event => {
            event.preventDefault();
            navigate('/');
            setSection('Lobby')
        }}><BrandMark/><span><span
            className="brand-dot">®</span></span></a>
            <nav className={menu ? 'open' : ''}>{['Lobby', 'Stories', 'Relationship court', 'Lovometer'].map(n =>
                <button className={section === n ? 'active' : ''} onClick={() => {
                    if (route.kind !== 'home') navigate('/');
                    setSection(n);
                    setMenu(false)
                }} key={n}>{n}</button>)}</nav>
            <div className="head-actions">
                <button className="theme-toggle icon" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} aria-pressed={theme==='dark'} title={theme==='dark'?'Switch to light mode':'Switch to dark mode'}>{theme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button>
                <button className="icon" aria-label="Saved stories" onClick={() => {
                    navigate('/');
                    setSection('Saved stories')
                }}>
                    <Bookmark size={20}/></button>
                {user && !user.isAnonymous ?
                    <button className="button small" onClick={() => setModal('profile')}><Avatar n={avatar}
                                                                                                 size={27}/><span className="account-name">{name}</span><Badge
                        level={level}/></button> :
                    <button className="button small" onClick={() => setModal('auth')}>Check in <span>✦</span></button>}
                <button className="mobile icon" aria-label="Open menu" onClick={() => setMenu(!menu)}><Menu/></button>
            </div>
        </header>
        {connection !== 'ready' && <div className="demo-bar"
                                        role="status">{connection === 'connecting' ? 'Connecting to the hotel…' : 'The live community is unavailable right now. Please try again shortly.'}</div>}
        <main>{route.kind === 'missing' &&
            <div className="healing-note">This link is unavailable. <button className="text-button"
                                                                            onClick={() => navigate('/')}>Go to the
                lobby</button></div>}{section === 'Lobby' && <>
            <section className="hero hero-centered">
                <div className="hero-copy"><span className="eyebrow"><span/> OPEN 24/7 FOR YOUR FEELINGS</span><h1>Go
                    on.<br/>Let it all out.</h1><p>The heartbreak. The plot twist. The “it’s complicated.” Share your
                    story with people who get it. There’s room for every feeling here.</p>
                    <div className="hero-actions">
                        <button className="button primary" onClick={() => setModal('story')}>Spill your heart <Heart
                            size={18}/></button>
                        <button className="ghost-button" onClick={async () => {
                            try {
                                await identity();
                                setSection('Stories');
                                toast('Ghost mode: a little mystery, all the feelings.')
                            } catch (error) {
                                toast(reportUserError(error, 'ghost'))
                            }
                        }}><Ghost size={19}/> Continue as a ghost
                        </button>
                    </div>
                    <p className="online-presence" role="status" aria-live="polite"
                       title="Active browser accounts seen in the last 90 seconds. Multiple tabs on the same account count once.">
                        <span className={'online-dot' + (onlinePresence.count === null ? ' is-unavailable' : '')}
                              aria-hidden="true"/>
                        {onlinePresence.count === null ? (onlinePresence.unavailable ? 'Online count unavailable' : 'Checking who’s here…') : <>
                            <strong>{onlinePresence.count.toLocaleString()}</strong> {onlinePresence.count === 1 ? 'person here right now' : 'people here right now'}</>}
                    </p>
                    <div className="social-proof">
                        <div className="avatar-stack">{[0, 1, 2, 3].map(n => <Avatar n={n} size={33} key={n}/>)}</div>
                        <span>No perfect people.<br/><strong>Just really good company.</strong></span></div>
                </div>
            </section>

            <section className="rooms">

                <div className="section-heading">
                    <div><span className="eyebrow">PICK YOUR EMOTIONAL ADVENTURE</span><h2>There’s a room for that.</h2>
                    </div>
                    <span className="handwriting">all feelings welcome ↴</span></div>
                <div className="room-grid">{[{
                    icon: <MessageCircle/>,
                    label: 'The story lounge',
                    text: 'Good love. Bad love. Tell us everything.',
                    to: 'Stories',
                    color: 'peach'
                }, {
                    icon: <Scale/>,
                    label: 'Relationship court',
                    text: 'Red flag or overreaction? The jury is in.',
                    to: 'Relationship court',
                    color: 'lavender'
                }, {
                    icon: <Heart/>,
                    label: 'The Lovometer',
                    text: 'Big chemistry? Let’s check the vibes.',
                    to: 'Lovometer',
                    color: 'green'
                }, {
                    icon: <Sparkles/>,
                    label: 'The healing room',
                    text: 'Does the pain ever end? Let’s talk.',
                    to: 'Does the pain ever end?',
                    color: 'yellow'
                }].map(r => <button className={'room ' + r.color} key={r.label} onClick={() => {
                    setSection(r.to);
                    setFilter('All feelings')
                }}><span className="room-icon">{r.icon}</span><h3>{r.label}</h3><p>{r.text}</p><span
                    className="room-sticker">{r.to === 'Lovometer' ? '♡' : r.to === 'Stories' ? '“' : r.to === 'Relationship court' ? '⚖' : '✦'}</span>
                </button>)}</div>
            </section>
        </>}
            {section === 'Lovometer' ?
                <section className="lovometer stories-section">
                    <div className="section-heading">
                        <div><span className="eyebrow">THE HOTEL’S VERY UNOFFICIAL LOVE LAB</span>
                            <h2>Love is weird. Check the vibes.</h2>
                        </div>
                    </div>
                    <p>A playful reflection
                        on your relationship. No predictions, just a conversation starter. Names don’t affect your
                        result; your answers do.</p>
                    <div className="love-layout">
                        <form className="panel" onSubmit={e => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            setLove({
                                a: String(f.get('a')),
                                b: String(f.get('b')),
                                values: dimensions.map(d => Number(f.get(d.name)))
                            })
                        }}>
                            <div className="two-inputs"><label>Your nickname<input name="a" required maxLength={24}
                                                                                   placeholder="Peach"/></label><label>Their
                                nickname<input name="b" required maxLength={24} placeholder="Plum"/></label></div>
                            {dimensions.map(d => <label className="range-label"
                                                        key={d.name}><strong>{d.name}</strong><span
                                className="dimension-description">{d.description}</span><input type="range"
                                                                                               name={d.name} min="1"
                                                                                               max="5" defaultValue="3"
                                                                                               aria-label={`${d.name}: 1 is rough, 5 is strong`}/><span
                                className="range-scale"><span>1 · Needs care</span><span>5 · Feeling strong</span></span></label>)}
                            <button className="button primary">Read the room <Sparkles size={18}/></button>
                            <small>Use nicknames. No birthdays or private details needed.</small></form>
                        <div className={love ? 'result-shell' : 'panel result'}>{love ?
                            <LoveResultCard result={love} onError={toast} dark={theme==='dark'}/> : <>
                                <div className="empty-heart">♡</div>
                                <h2>Your feelings,<br/>in full colour.</h2><p>Answer five little questions to see your
                                relationship snapshot.</p></>}</div>
                    </div>
                </section> : <section className="stories-section">
                    <div className="section-heading">
                        <div><span
                            className="eyebrow">{section === 'Relationship court' ? 'COURT OF LOVE · THE COMMUNITY JURY' : section === 'Does the pain ever end?' ? 'ONE DAY AT A TIME' : 'REAL FEELINGS. ZERO FILTERS.'}</span>
                            <h2>{section === 'Lobby' ? 'Fresh from the feelings floor.' : section === 'Stories' ? 'The story lounge.' : section === 'Saved stories' ? 'Your saved stories.' : section === 'Relationship court' ? 'Order in the court.' : 'Does the pain ever end?'}</h2>
                        </div>
                        <button className="button" onClick={() => setModal('story')}><Plus
                            size={18}/> {section === 'Relationship court' ? 'Submit your case' : 'Share a story'}
                        </button>
                    </div>
                    {section === 'Relationship court' &&
                        <p>The jury can disagree without being unkind. Share your case using “The audacity,” then vote
                            and explain your verdict in the comments.</p>}{section === 'Does the pain ever end?' &&
                    <div className="healing-note">It can get lighter. Some days you’ll feel it; some days you won’t.
                        Share a small win, take a breath, and give yourself the kindness you’d give a friend.</div>}
                    <div className="filters">
                        <div>{tags.map(t => <button key={t} className={filter === t ? 'selected' : ''}
                                                    onClick={() => setFilter(t)}>{t === 'All feelings' ? '✦ ' : t === 'Healing era' ? '✿ ' : t === 'The audacity' ? '⚡ ' : t === 'Self-love club' ? '♡ ' : '☁ '}{t}</button>)}</div>
                        <label className="sort">Sort <select value={sort} onChange={e => setSort(e.target.value)}>
                            <option>Popular</option>
                            <option>Newest</option>
                        </select></label></div>
                    {route.kind === 'story' && section === 'Stories' && <div className="shared-story-tools">
                        <button className="button" onClick={() => {
                            navigate('/');
                            setSection('Stories')
                        }}>All stories
                        </button>
                        {!sharedResolved && <span
                            role="status">{connection === 'error' ? 'Could not load this link.' : 'Opening the shared story…'}</span>}{sharedResolved && !stories.some(story => story.id === route.storyId) &&
                        <p>This story is unavailable or has been
                            deleted.</p>}{sharedResolved && route.commentId && stories.some(story => story.id === route.storyId) && !stories.find(story => story.id === route.storyId)?.comments.some(comment => comment.id === route.commentId) &&
                        <p>This comment is unavailable or has been deleted.</p>}</div>}
                    <div className="story-grid">{visible.map((s, i) => <article className={'story-card tone-' + i % 4}
                                                                                key={s.id} id={'story-' + s.id}>
                        <div className="story-meta"><Avatar n={authorAvatar(s.uid, i % 5)} size={36}/>
                            <div>
                                <button className="author-name"
                                        onClick={() => openProfile(s.uid)}>{authorName(s.uid, s.author)}</button>
                                <span>Hotel guest · <Badge
                                    level={s.uid === uid ? level : 0}/></span></div>
                            <button className={'icon ' + (saved.includes(s.id) ? 'is-saved' : '')}
                                    aria-label={saved.includes(s.id) ? 'Unsave story' : 'Save story'}
                                    onClick={() => bookmark(s.id)}><Bookmark size={20}
                                                                             fill={saved.includes(s.id) ? 'currentColor' : 'none'}/>
                            </button>
                        </div>
                        <span className="tag">{s.tag}</span>
                        <button className="story-title" onClick={() => setOpened(opened === s.id ? '' : s.id)}>
                            <h3>{s.title}</h3></button>
                        <p>{s.body}</p>
                        <div className="card-actions">
                            <div className="votes" aria-busy={isVoting(s.id)}>
                                <button className={s.votes[uid] === 1 ? 'chosen' : ''} aria-label="Upvote story"
                                        aria-pressed={s.votes[uid] === 1} disabled={isVoting(s.id)}
                                        onClick={() => vote(s, 1)}><ThumbsUp size={16}/></button>
                                <span>{s.score + Object.values(s.votes).reduce((a, b) => a + b, 0)}</span>
                                <button className={s.votes[uid] === -1 ? 'chosen' : ''} aria-label="Downvote story"
                                        aria-pressed={s.votes[uid] === -1} disabled={isVoting(s.id)}
                                        onClick={() => vote(s, -1)}><ThumbsDown size={16}/></button>
                            </div>
                            <button className="comment-button" onClick={() => setOpened(opened === s.id ? '' : s.id)}>
                                <MessageCircle
                                    size={17}/>{s.comments.length} {s.comments.length === 1 ? 'reply' : 'replies'}
                            </button>
                            <button className="icon" aria-label="Share story" title="Share story"
                                    onClick={() => void share(storyPath(s.id), s.title)}><Share2 size={17}/></button>
                            <button className="icon report" aria-label="Report story" onClick={() => {
                                setModal('report:' + s.id)
                            }}><Flag size={15}/></button>
                        </div>
                        {opened === s.id &&
                            <div className="comments">{s.comments.map(c => <div
                                className={'reply' + (route.kind === 'story' && route.commentId === c.id ? ' shared-comment' : '')}
                                key={c.id} id={'comment-' + c.id}>
                                <div className="reply-author"><Avatar n={authorAvatar(c.uid)} size={28}/>
                                    <button className="author-name"
                                            onClick={() => openProfile(c.uid)}>{authorName(c.uid, c.author)}</button>
                                </div>
                                {c.parentId && <small>Replying in thread</small>}
                                <p>{c.body}</p>
                                <div>
                                    <button className={c.votes?.[uid] === 1 ? 'chosen' : ''}
                                            disabled={isVoting(s.id, c.id)} aria-pressed={c.votes?.[uid] === 1}
                                            onClick={() => vote(s, 1, c)}
                                            aria-label="Upvote comment">♡ {Object.values(c.votes || {}).reduce((a, b) => a + b, 0)}</button>
                                    <button className={c.votes?.[uid] === -1 ? 'chosen' : ''}
                                            disabled={isVoting(s.id, c.id)} aria-pressed={c.votes?.[uid] === -1}
                                            onClick={() => vote(s, -1, c)} aria-label="Downvote comment">−
                                    </button>
                                    <button onClick={() => setReplyTo(c.id)}>Reply</button>
                                    <button className="comment-share"
                                            onClick={() => void share(storyPath(s.id, c.id), 'A comment on ' + s.title)}>
                                        <Share2 size={13}/> Share
                                    </button>
                                </div>
                            </div>)}
                                <form onSubmit={async e => {
                                    e.preventDefault();
                                    const form = e.currentTarget;
                                    const f = new FormData(form);
                                    const body = String(f.get('reply')).trim();
                                    if (!body) return;
                                    try {
                                        const id = await identity();
                                        await saveReply(s, id, name, body, replyTo);
                                        setReplyTo('');
                                        form.reset()
                                    } catch (error) {
                                        toast(reportUserError(error, 'reply'))
                                    }
                                }}>{replyTo &&
                                    <button type="button" onClick={() => setReplyTo('')}>Cancel reply</button>}<label
                                    className="sr-only" htmlFor={'reply-' + s.id}>Your reply</label><textarea
                                    id={'reply-' + s.id} name="reply" placeholder="A little kindness goes a long way…"
                                    required maxLength={1500}/>
                                    <button className="button small">Post reply</button>
                                </form>
                            </div>}</article>)}</div>
                    {visible.length === 0 && !(route.kind === 'story' && section === 'Stories') &&
                        <div className="empty-state"><Bookmark size={38}/><h3>No stories here yet.</h3>
                            <p>{section === 'Saved stories' ? 'Tap the bookmark on a story to keep it close.' : 'Be the first to share a feeling.'}</p>
                        </div>}
                    <div className="bottom-note"><span>✦</span> You don’t have to have it all figured out to belong
                        here. <span>✦</span></div>
                </section>}
            {section === 'Lobby' && <section className="membership">
                <div><span className="eyebrow">FROM FIRST FEELINGS TO LOVE LEGEND</span><h2>Wear your heart.<br/>Earn
                    your stripes.</h2><p>Your stories, kindness, and time here count.<br/>Five levels. One very big
                    heart.</p></div>
                <div className="tier-row">{tiers.map((t, i) => <div key={t}><Badge
                    level={i}/><strong>{t}</strong><small>{[0, 40, 150, 400, 1000][i]} points</small></div>)}</div>
            </section>}
        </main>
        <footer className="site-footer">
            <div className="footer-card">
                <svg className="footer-charm" viewBox="0 0 100 120" aria-hidden="true">
                    <path d="M20 85V42C20 0 80 0 80 42V85L65 76 50 86 35 76Z" fill="#fff7ed" stroke="#2c2234"
                          strokeWidth="4"/>
                    <circle cx="39" cy="43" r="5"/>
                    <circle cx="62" cy="43" r="5"/>
                    <path d="M43 57Q51 65 59 57" fill="none" stroke="#2c2234" strokeWidth="4"/>
                    <path d="M35 92Q50 104 70 95" fill="none" stroke="#2c2234" strokeWidth="4"/>
                </svg>
                <div className="footer-top"><a className="footer-wordmark" href="/" onClick={event => {
                    event.preventDefault();
                    navigate('/');
                    setSection('Lobby');
                    window.scrollTo({top: 0, behavior: 'smooth'})
                }}>heartbreak hotel<span>®</span></a>
                    <nav aria-label="Footer navigation">
                        <button onClick={() => {
                            navigate('/');
                            setSection('Lobby');
                            window.scrollTo({top: 0, behavior: 'smooth'})
                        }}>THE LOBBY
                        </button>
                        <button onClick={() => {
                            navigate('/');
                            setSection('Stories');
                            window.scrollTo({top: 0, behavior: 'smooth'})
                        }}>STORIES
                        </button>
                        <button onClick={() => {
                            navigate('/');
                            setSection('Lovometer');
                            window.scrollTo({top: 0, behavior: 'smooth'})
                        }}>LOVOMETER
                        </button>
                        <button onClick={() => setModal('guidelines')}>HOUSE RULES</button>
                        <button onClick={() => setModal('privacy')}>PRIVACY</button>
                    </nav>
                </div>
                <div className="footer-bottom"><p>© {new Date().getFullYear()} HEARTBREAK HOTEL · MADE FOR FEELING
                    THINGS.</p>
                    <button className="button primary" onClick={() => window.scrollTo({
                        top: 0,
                        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
                    })}>BACK TO TOP
                    </button>
                </div>
            </div>
            <p className="footer-credit">
                © {new Date().getFullYear()} <a href="https://willsekanem.vercel.app" target="_blank"
                                                rel="noopener noreferrer">me</a>
                <span aria-hidden="true"> · </span>
                <a href="mailto:ekanemwills1@gmail.com">mailto:me</a>
            </p>
        </footer>
        {notice && <div role="status" className="toast">{notice}
            <button className="icon" aria-label="Dismiss message" onClick={() => setNotice('')}><X size={16}/></button>
        </div>}
        {modal && <div className="overlay" onClick={closeModal}>
            <section className="modal" role="dialog" aria-modal="true"
                     aria-label={modal === 'story' ? 'Share your story' : modal === 'delete-account' ? 'Delete account' : modal === 'profile' ? 'Edit profile' : modal === 'public-profile' ? 'User profile' : 'Hotel information'}
                     onClick={e => e.stopPropagation()}>
                <button autoFocus className="close icon" aria-label="Close dialog" disabled={accountDeleting}
                        onClick={closeModal}><X/>
                </button>
                {modal === 'story' ? <><span className="eyebrow">YOUR ROOM IS READY</span><h2>Spill your heart.</h2>
                    <p>No real names, personal contact details, or identifying information about anyone else.</p>
                    <form onSubmit={submitStory}><label>The headline<input name="title" required maxLength={140}
                                                                           placeholder="So, here’s what happened…"/></label><label>Pick
                        a feeling<select name="tag">{tags.slice(1).map(t => <option
                            key={t}>{t}</option>)}</select></label><label>Your story<textarea name="body" required
                                                                                              minLength={10}
                                                                                              maxLength={5000} rows={6}
                                                                                              placeholder="Start anywhere. We’re listening."/></label>
                        <button disabled={busy}
                                className="button primary">{busy ? 'Checking in…' : 'Post your story'}</button>
                    </form>
                </> : modal === 'auth' ? <><Avatar n={avatar} size={70}/>
                    <h2>{authMode === 'register' ? 'Find your people.' : 'Welcome back.'}</h2><p>Pick a little alter
                        ego. Bring your whole heart.</p>
                    <div className="avatar-picker">{[0, 1, 2, 3, 4].map(n => <button
                        className={avatar === n ? 'picked' : ''} aria-label={`Choose avatar ${n + 1}`}
                        onClick={() => setAvatar(n)} key={n}><Avatar n={n}/></button>)}</div>
                    <form onSubmit={submitAuth}>{authMode === 'register' &&
                        <label>Display name<input name="name" required maxLength={30} autoComplete="nickname"
                                                  placeholder="hopeless.romantic"/></label>}<label>Email<input
                        name="email" type="email" required autoComplete="email"/></label><label>Password<input
                        name="password" type="password" required minLength={8}
                        autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}/></label>{authMode === 'register' &&
                        <label className="checkbox"><input type="checkbox" required/> I’m 13 or older and agree to the
                            house rules.</label>}
                        <button disabled={busy}
                                className="button primary">{busy ? 'One moment…' : authMode === 'register' ? 'Create my account' : 'Check in'}</button>
                    </form>
                    {authMode === 'login' && <form onSubmit={async e => {
                        e.preventDefault();
                        const email = String(new FormData(e.currentTarget).get('reset-email'));
                        try {
                            await sendPasswordResetEmail(auth, email);
                            toast('If an account exists, a reset link will be sent.')
                        } catch (error) {
                            toast(reportUserError(error, 'reset-password'))
                        }
                    }}><label>Forgot your password?<input name="reset-email" type="email" required
                                                          placeholder="Your account email"/></label>
                        <button className="text-button">Send reset link</button>
                    </form>}
                    <button className="text-button"
                            onClick={() => setAuthMode(authMode === 'register' ? 'login' : 'register')}>{authMode === 'register' ? 'Already have a room? Sign in' : 'New here? Create an account'}</button>
                </> : modal === 'public-profile' && route.kind === 'profile' ?
                    <PublicProfilePanel key={route.uid} uid={route.uid} starters={seed}
                                        renderAvatar={(number, size) => <Avatar n={number} size={size}/>}
                                        onStory={id => navigate(storyPath(id))}
                                        onShare={() => void share(profilePath(route.uid), 'A room at Heartbreak Hotel')}
                                        onEdit={user && !user.isAnonymous && user.uid === route.uid ? () => setModal('profile') : undefined}/> : modal === 'share' && shareTarget ? <>
                        <h2>Share this feeling.</h2><p>{shareTarget.title}</p><label>Copy this link<input readOnly
                                                                                                          value={shareTarget.url}
                                                                                                          onFocus={event => event.target.select()}/></label></> : modal === 'delete-account' && user && !user.isAnonymous ?
                        <DeleteAccountPanel user={user} onBusy={setAccountDeleting} onDeleted={() => {
                            setSaved([]);
                            setBio('');
                            setProfileName('');
                            setAvatar(0);
                            setModal('');
                            navigate('/');
                            setSection('Lobby');
                            toast('Your account and personal content have been deleted.')
                        }}/> : modal === 'profile' && user && !user.isAnonymous ? <><Avatar n={avatar} size={80}/><h2
                            className="persona-name">{name}</h2><h3><Badge level={level}/> {tiers[level]}</h3>
                            <p>{points} points · {posts} stories · {replies} replies · {days} days</p><ProfileEditor
                                user={user} name={name} bio={bio} avatar={avatar}
                                renderAvatar={(number, size) => <Avatar n={number} size={size}/>} onSaved={fields => {
                                setProfileName(fields.name);
                                setBio(fields.bio);
                                setAvatar(fields.avatar);
                                toast('Profile updated.')
                            }} onDelete={() => setModal('delete-account')}
                                onShare={() => void share(profilePath(user.uid), name + ' at Heartbreak Hotel')}/>
                            <button className="text-button" onClick={async () => {
                                try {
                                    await signOut(auth);
                                    setModal('')
                                } catch (error) {
                                    toast(reportUserError(error, 'sign-out'))
                                }
                            }}><LogOut size={16}/> Check out
                            </button>
                        </> : modal.startsWith('report:') ? <><h2>Keep the hotel kind.</h2>
                            <form onSubmit={async e => {
                                e.preventDefault();
                                if (!db) {
                                    toast('Reporting is temporarily unavailable. Please try again later.');
                                    return
                                }
                                try {
                                    const f = new FormData(e.currentTarget);
                                    const id = await identity();
                                    await addDoc(collection(db, 'reports'), {
                                        storyId: modal.split(':')[1],
                                        reason: f.get('reason'),
                                        uid: id,
                                        createdAt: serverTimestamp()
                                    });
                                    setModal('');
                                    toast('Report received. Thank you.')
                                } catch (error) {
                                    toast(reportUserError(error, 'report'))
                                }
                            }}><label>What’s wrong?<select name="reason">
                                <option>Harassment or bullying</option>
                                <option>Personal information</option>
                                <option>Sexual or unsafe content</option>
                                <option>Spam</option>
                            </select></label>
                                <button className="button primary">Send report</button>
                            </form>
                        </> : modal === 'privacy' ? <><h2>Your privacy matters.</h2><p>Stories and comments are public.
                            Use
                            nicknames and never share addresses, phone numbers, or another person’s identifying
                            details.</p>
                            <p>Firebase stores account information and public community content. Saved stories are
                                private to
                                your account. Display names, bios, and avatars are public and shareable. Avatar choices
                                and guest bookmarks may also be stored in this browser. Your email
                                is never shown on stories.</p><p>Lovometer inputs stay in your browser and are not
                                submitted to
                                a server. Ghost mode uses a persistent anonymous identity; it does not make your
                                activity
                                untraceable.</p><p>Deleting your account removes your content and profiles. A minimal
                                deletion record is kept to block old sessions from writing again; other people’s replies
                                are retained.</p></> : <><h2>The house rules.</h2><p>Be kind. Disagree with ideas, never
                            attack
                            people. No bullying, doxxing, explicit sexual content, hate, threats, or spam. This is a
                            community
                            for ages 13+.</p><p>Tell your story without exposing someone else’s identity. Use the flag
                            on a
                            story to report concerns. Community voting is an opinion, not professional advice.</p><p>If
                            you feel
                            overwhelmed, step away and talk to someone you trust. This community does not provide crisis
                            support
                            or therapy.</p></>}</section>
        </div>}</>
}

createRoot(document.getElementById('root')!).render(
    <>
        <App/>
        <Analytics mode={import.meta.env.MODE === 'production' ? 'production' : 'development'}/>
    </>
);
