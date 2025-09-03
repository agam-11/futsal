import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { motion } from "framer-motion";

// --- Reusable Matchup Component ---
const Matchup = ({ match, teams }) => {
  const getTeam = (id) => teams[id] || { name: "TBD" };

  const team1 = getTeam(match?.team_1_id);
  const team2 = getTeam(match?.team_2_id);

  const score1 = match?.team_1_score ?? "-";
  const score2 = match?.team_2_score ?? "-";

  const isFinal = score1 !== "-" && score2 !== "-";
  const team1Wins = isFinal && score1 > score2;
  const team2Wins = isFinal && score2 > score1;

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm w-64 rounded-lg shadow-lg border border-gray-700">
      <div
        className={`flex justify-between items-center p-3 rounded-t-lg transition-colors duration-300 ${
          team1Wins ? "bg-emerald-600" : "bg-gray-700/50"
        }`}
      >
        <span
          className={`font-semibold truncate ${
            team1Wins ? "text-white" : "text-gray-300"
          }`}
        >
          {team1.name}
        </span>
        <span
          className={`font-bold text-lg ${
            team1Wins ? "text-white" : "text-emerald-300"
          }`}
        >
          {score1}
        </span>
      </div>
      <div
        className={`flex justify-between items-center p-3 rounded-b-lg transition-colors duration-300 ${
          team2Wins ? "bg-emerald-600" : "bg-gray-700/50"
        }`}
      >
        <span
          className={`font-semibold truncate ${
            team2Wins ? "text-white" : "text-gray-300"
          }`}
        >
          {team2.name}
        </span>
        <span
          className={`font-bold text-lg ${
            team2Wins ? "text-white" : "text-emerald-300"
          }`}
        >
          {score2}
        </span>
      </div>
    </div>
  );
};

// --- Main Brackets Component ---
const Brackets = () => {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      const { data: teamsData, error: teamsError } = await supabase
        .from("teams")
        .select("*");
      if (teamsError) throw teamsError;
      const teamsMap = teamsData.reduce((acc, team) => {
        acc[team.id] = team;
        return acc;
      }, {});
      setTeams(teamsMap);

      const { data: matchesData, error: matchesError } = await supabase
        .from("matches")
        .select("*")
        .order("round", { ascending: true })
        .order("created_at");
      if (matchesError) throw matchesError;
      setMatches(matchesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel("matches_and_teams_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        fetchData
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teams" },
        fetchData
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const rounds = useMemo(() => {
    return matches.reduce((acc, match) => {
      const round = match.round || 1;
      if (!acc[round]) {
        acc[round] = [];
      }
      acc[round].push(match);
      return acc;
    }, {});
  }, [matches]);

  if (loading)
    return (
      <div className="text-center p-10 text-xl">Loading Tournament...</div>
    );
  if (error)
    return <div className="text-center p-10 text-red-400">Error: {error}</div>;

  const roundKeys = Object.keys(rounds).sort((a, b) => a - b);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 sm:p-8 overflow-x-auto">
      <motion.h1
        className="text-4xl sm:text-5xl font-bold text-center mb-16 text-emerald-400 tracking-wider"
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Tournament Bracket
      </motion.h1>

      <div className="flex justify-center">
        {/* Main container for all rounds */}
        <div className="flex items-start justify-start px-4 space-x-12 md:space-x-24">
          {roundKeys.map((roundKey) => (
            <div key={roundKey} className="flex flex-col items-center shrink-0">
              <h2 className="text-xl font-bold text-gray-400 tracking-widest uppercase mb-8">
                Round {roundKey}
              </h2>
              {/* Container for matches in this round */}
              <div className="flex flex-col justify-around gap-8">
                {rounds[roundKey].map((match) => (
                  <motion.div
                    key={match.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <Matchup match={match} teams={teams} />
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Brackets;
