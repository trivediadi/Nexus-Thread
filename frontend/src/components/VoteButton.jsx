import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowBigDown, ArrowBigUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';

function VoteButton({
  score = 0,
  onVote,
  initialUserVote = 0,
  compact = false,
  onScoreChange,
  onError,
}) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [displayScore, setDisplayScore] = useState(score);
  const [userVote, setUserVote] = useState(() => (isAuthenticated ? initialUserVote : 0));
  const [prevProps, setPrevProps] = useState({ score, initialUserVote, isAuthenticated });
  const [isPending, setIsPending] = useState(false);
  const inFlightRef = useRef(false);

  if (
    prevProps.score !== score ||
    prevProps.initialUserVote !== initialUserVote ||
    prevProps.isAuthenticated !== isAuthenticated
  ) {
    if (prevProps.score !== score) {
      setDisplayScore(score);
    }
    if (
      prevProps.initialUserVote !== initialUserVote ||
      prevProps.isAuthenticated !== isAuthenticated
    ) {
      setUserVote(isAuthenticated ? initialUserVote : 0);
    }
    setPrevProps({ score, initialUserVote, isAuthenticated });
  }

  const handleVote = async (clickedDir) => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    if (!onVote || inFlightRef.current) return;

    const prevScore = displayScore;
    const prevVote = userVote;
    const nextDir = prevVote === clickedDir ? 0 : clickedDir;
    const optimisticScore = prevScore + (nextDir - prevVote);

    inFlightRef.current = true;
    setIsPending(true);
    setUserVote(nextDir);
    setDisplayScore(optimisticScore);
    if (onError) onError(null);

    try {
      const result = await onVote(nextDir);
      const confirmedScore =
        typeof result?.new_score === 'number' ? result.new_score : optimisticScore;
      setDisplayScore(confirmedScore);
      if (onScoreChange) onScoreChange(confirmedScore, nextDir);
    } catch (error) {
      const status = error?.response?.status;
      setDisplayScore(prevScore);

      if (status === 409 && (nextDir === 1 || nextDir === -1)) {
        // Backend says a vote in this direction already exists (e.g. from a prior session)
        setUserVote(nextDir);
        if (onError) onError('Already voted in that direction. Click again to remove your vote.');
      } else if (status === 404 && nextDir === 0) {
        setUserVote(0);
      } else {
        setUserVote(prevVote);
        if (onError) onError(getApiErrorMessage(error, 'Could not submit vote.'));
      }
    } finally {
      inFlightRef.current = false;
      setIsPending(false);
    }
  };

  const buttonPadding = compact ? 'p-1' : 'p-1.5';
  const iconSize = compact ? 'h-4 w-4' : 'h-4.5 w-4.5';
  const scoreClass = compact ? 'min-w-[1.25rem] text-xs' : 'min-w-[1.5rem] text-xs sm:text-sm';

  return (
    <div
      className={`inline-flex items-center rounded-full border border-border bg-canvas transition-colors ${
        userVote === 1
          ? 'border-highlight/40 bg-highlight/10'
          : userVote === -1
            ? 'border-rose-400/40 bg-rose-500/10'
            : ''
      }`}
    >
      <button
        type="button"
        onClick={() => handleVote(1)}
        disabled={isPending}
        aria-label={userVote === 1 ? 'Remove upvote' : 'Upvote'}
        aria-pressed={userVote === 1}
        className={`cursor-pointer rounded-l-full ${buttonPadding} transition-colors hover:bg-elevated hover:text-highlight disabled:cursor-not-allowed disabled:opacity-60 ${
          userVote === 1 ? 'text-highlight' : 'text-muted'
        }`}
      >
        <ArrowBigUp
          className={`${iconSize} ${userVote === 1 ? 'fill-highlight/30' : ''}`}
          aria-hidden="true"
        />
      </button>

      <span
        className={`px-0.5 text-center font-semibold tabular-nums ${scoreClass} ${
          userVote === 1
            ? 'text-highlight'
            : userVote === -1
              ? 'text-rose-400'
              : 'text-ink'
        }`}
      >
        {displayScore}
      </span>

      <button
        type="button"
        onClick={() => handleVote(-1)}
        disabled={isPending}
        aria-label={userVote === -1 ? 'Remove downvote' : 'Downvote'}
        aria-pressed={userVote === -1}
        className={`cursor-pointer rounded-r-full ${buttonPadding} transition-colors hover:bg-elevated hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-60 ${
          userVote === -1 ? 'text-rose-400' : 'text-muted'
        }`}
      >
        <ArrowBigDown
          className={`${iconSize} ${userVote === -1 ? 'fill-rose-400/30' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

export default VoteButton;
