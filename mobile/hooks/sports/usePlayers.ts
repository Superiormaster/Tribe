import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { getPlayers } from "@/lib/sports/players";
import type { Player } from "@/utils/sports/types/sports";

interface UsePlayersOptions {
  enabled?: boolean;
}

interface UsePlayersReturn {
  players: Player[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function usePlayers({
  enabled = true,
}: UsePlayersOptions = {}): UsePlayersReturn {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] =
    useState<string | null>(null);

  const fetchPlayers = useCallback(async () => {
    if (!enabled) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getPlayers();

      setPlayers(
        Array.isArray(data) ? data : []
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load players.";

      setError(message);
      setPlayers([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

  return {
    players,
    loading,
    error,
    refetch: fetchPlayers,
  };
}