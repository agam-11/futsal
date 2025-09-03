import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { motion, AnimatePresence } from "framer-motion";

const Admin = () => {
  const navigate = useNavigate();
  // Team State
  const [teams, setTeams] = useState([]);
  const [newTeamName, setNewTeamName] = useState("");

  // Match State
  const [matches, setMatches] = useState([]);
  const [newMatch, setNewMatch] = useState({
    team_1_id: "",
    team_2_id: "",
    match_time: "",
    round: 1,
  });

  // UI State for Collapsibles
  const [openRound, setOpenRound] = useState(null);

  // General State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch both teams and matches when the component mounts
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [teamsResponse, matchesResponse] = await Promise.all([
          supabase.from("teams").select("*").order("name", { ascending: true }),
          supabase
            .from("matches")
            .select("*")
            .order("round", { ascending: true })
            .order("match_time", { ascending: true }),
        ]);

        if (teamsResponse.error) throw teamsResponse.error;
        if (matchesResponse.error) throw matchesResponse.error;

        setTeams(teamsResponse.data);
        const formattedMatches = matchesResponse.data.map((m) => ({
          ...m,
          team_1_score: m.team_1_score ?? 0,
          team_2_score: m.team_2_score ?? 0,
        }));
        setMatches(formattedMatches);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // TEAM HANDLERS
  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    try {
      const { data, error } = await supabase
        .from("teams")
        .insert([{ name: newTeamName }])
        .select();

      if (error) throw error;

      setTeams(
        [...teams, data[0]].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewTeamName("");
    } catch (error) {
      setError(error.message);
    }
  };

  const handleDeleteTeam = async (teamId) => {
    try {
      const { error } = await supabase.from("teams").delete().eq("id", teamId);

      if (error) throw error;
      setTeams(teams.filter((team) => team.id !== teamId));

      if (newMatch.team_1_id === teamId) {
        setNewMatch((prev) => ({ ...prev, team_1_id: "" }));
      }
      if (newMatch.team_2_id === teamId) {
        setNewMatch((prev) => ({ ...prev, team_2_id: "" }));
      }
    } catch (error) {
      setError(error.message);
    }
  };

  // MATCH HANDLERS
  const handleCreateMatch = async (e) => {
    e.preventDefault();
    const { team_1_id, team_2_id, match_time, round } = newMatch;
    if (
      !team_1_id ||
      !team_2_id ||
      !match_time ||
      !round ||
      team_1_id === team_2_id
    ) {
      setError(
        "Please select two different teams, a match time, and a round number."
      );
      return;
    }
    setError(null);

    try {
      const { data, error } = await supabase
        .from("matches")
        .insert([
          {
            team_1_id,
            team_2_id,
            match_time,
            round,
            team_1_score: 0,
            team_2_score: 0,
          },
        ])
        .select();

      if (error) throw error;

      setMatches(
        [...matches, { ...data[0], team_1_score: 0, team_2_score: 0 }].sort(
          (a, b) =>
            a.round - b.round || new Date(a.match_time) - new Date(b.match_time)
        )
      );

      setNewMatch({ team_1_id: "", team_2_id: "", match_time: "", round: 1 });
    } catch (error) {
      setError(error.message);
    }
  };

  const handleScoreChange = (matchId, teamField, value) => {
    setMatches(
      matches.map((m) =>
        m.id === matchId ? { ...m, [teamField]: parseInt(value, 10) || 0 } : m
      )
    );
  };

  const handleUpdateScore = async (matchId) => {
    const match = matches.find((m) => m.id === matchId);
    if (!match) return;

    try {
      const { error } = await supabase
        .from("matches")
        .update({
          team_1_score: match.team_1_score,
          team_2_score: match.team_2_score,
        })
        .eq("id", matchId);

      if (error) throw error;
    } catch (error) {
      setError(error.message);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const getTeamNameById = (id) =>
    teams.find((t) => t.id === id)?.name || "Unknown Team";

  // Group matches by round for the collapsible UI
  const groupedMatches = useMemo(() => {
    return matches.reduce((acc, match) => {
      const round = match.round || 1;
      if (!acc[round]) {
        acc[round] = [];
      }
      acc[round].push(match);
      return acc;
    }, {});
  }, [matches]);

  // Set the first round to be open by default
  useEffect(() => {
    if (!openRound && Object.keys(groupedMatches).length > 0) {
      const firstRoundKey = Object.keys(groupedMatches).sort(
        (a, b) => a - b
      )[0];
      setOpenRound(firstRoundKey);
    }
  }, [groupedMatches, openRound]);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-emerald-400">
            Admin Dashboard
          </h1>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700 transition"
          >
            Logout
          </button>
        </div>

        {error && (
          <div className="p-4 mb-4 text-center text-sm text-red-400 bg-red-900 bg-opacity-50 rounded-lg">
            {error}
          </div>
        )}

        {/* --- TEAM MANAGEMENT --- */}
        <div className="bg-gray-800 p-6 rounded-2xl shadow-lg mb-8">
          {/* ... Team management JSX is unchanged ... */}
          <h2 className="text-2xl font-semibold mb-4 text-emerald-300">
            Create New Team
          </h2>
          <form onSubmit={handleCreateTeam} className="flex gap-4">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="Enter team name"
              className="flex-grow p-3 bg-gray-700 rounded-lg border border-gray-600 focus:border-emerald-500 focus:ring-emerald-500 focus:outline-none transition"
            />
            <button
              type="submit"
              className="px-6 py-3 font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition"
            >
              Add Team
            </button>
          </form>
        </div>
        <div className="bg-gray-800 p-6 rounded-2xl shadow-lg mb-8">
          <h2 className="text-2xl font-semibold mb-4 text-emerald-300">
            Manage Teams
          </h2>
          {loading ? (
            <p>Loading teams...</p>
          ) : (
            <div className="space-y-3">
              {teams.length > 0 ? (
                teams.map((team) => (
                  <div
                    key={team.id}
                    className="flex justify-between items-center p-4 bg-gray-700 rounded-lg"
                  >
                    <span className="font-medium">{team.name}</span>
                    <button
                      onClick={() => handleDeleteTeam(team.id)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-gray-400">No teams created yet.</p>
              )}
            </div>
          )}
        </div>

        {/* --- MATCH MANAGEMENT --- */}
        <div className="bg-gray-800 p-6 rounded-2xl shadow-lg mb-8">
          {/* ... Schedule match JSX is unchanged ... */}
          <h2 className="text-2xl font-semibold mb-4 text-emerald-300">
            Schedule New Match
          </h2>
          <form
            onSubmit={handleCreateMatch}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
          >
            <div className="lg:col-span-1">
              <label className="text-sm text-gray-400 mb-1 block">Team 1</label>
              <select
                value={newMatch.team_1_id}
                onChange={(e) =>
                  setNewMatch({ ...newMatch, team_1_id: e.target.value })
                }
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 focus:outline-none"
              >
                <option value="">Select Team</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-1">
              <label className="text-sm text-gray-400 mb-1 block">Team 2</label>
              <select
                value={newMatch.team_2_id}
                onChange={(e) =>
                  setNewMatch({ ...newMatch, team_2_id: e.target.value })
                }
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 focus:outline-none"
              >
                <option value="">Select Team</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-1">
              <label className="text-sm text-gray-400 mb-1 block">
                Match Time
              </label>
              <input
                type="datetime-local"
                value={newMatch.match_time}
                onChange={(e) =>
                  setNewMatch({ ...newMatch, match_time: e.target.value })
                }
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 focus:outline-none"
              />
            </div>
            <div className="lg:col-span-1">
              <label className="text-sm text-gray-400 mb-1 block">Round</label>
              <input
                type="number"
                min="1"
                placeholder="1"
                value={newMatch.round}
                onChange={(e) =>
                  setNewMatch({
                    ...newMatch,
                    round: parseInt(e.target.value) || 1,
                  })
                }
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="md:col-span-2 lg:col-span-4 px-6 py-3 font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition"
            >
              Create Match
            </button>
          </form>
        </div>

        {/* --- REBUILT MANAGE MATCHES & SCORES --- */}
        <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
          <h2 className="text-2xl font-semibold mb-4 text-emerald-300">
            Manage Matches & Scores
          </h2>
          {loading ? (
            <p>Loading matches...</p>
          ) : (
            <div className="space-y-2">
              {Object.keys(groupedMatches).length > 0 ? (
                Object.keys(groupedMatches)
                  .sort((a, b) => a - b)
                  .map((roundKey) => (
                    <div
                      key={roundKey}
                      className="bg-gray-700 rounded-lg overflow-hidden"
                    >
                      <button
                        onClick={() =>
                          setOpenRound(openRound === roundKey ? null : roundKey)
                        }
                        className="w-full text-left p-4 flex justify-between items-center bg-gray-700 hover:bg-gray-600 transition"
                      >
                        <span className="font-bold text-lg">
                          Round {roundKey}
                        </span>
                        <motion.span
                          animate={{ rotate: openRound === roundKey ? 180 : 0 }}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </motion.span>
                      </button>
                      <AnimatePresence>
                        {openRound === roundKey && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="p-4 space-y-4 border-t border-gray-600">
                              {groupedMatches[roundKey].map((match) => (
                                <div
                                  key={match.id}
                                  className="bg-gray-800 p-4 rounded-lg grid grid-cols-3 gap-4 items-center"
                                >
                                  <div className="col-span-3 text-center text-xs text-gray-400 mb-2">
                                    {new Date(
                                      match.match_time
                                    ).toLocaleString()}
                                  </div>
                                  <div className="flex items-center gap-2 justify-end">
                                    <span className="font-bold text-right">
                                      {getTeamNameById(match.team_1_id)}
                                    </span>
                                    <input
                                      type="number"
                                      value={match.team_1_score}
                                      onChange={(e) =>
                                        handleScoreChange(
                                          match.id,
                                          "team_1_score",
                                          e.target.value
                                        )
                                      }
                                      className="w-16 p-2 text-center bg-gray-900 rounded-md"
                                    />
                                  </div>
                                  <div className="text-center font-bold text-lg">
                                    vs
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="number"
                                      value={match.team_2_score}
                                      onChange={(e) =>
                                        handleScoreChange(
                                          match.id,
                                          "team_2_score",
                                          e.target.value
                                        )
                                      }
                                      className="w-16 p-2 text-center bg-gray-900 rounded-md"
                                    />
                                    <span className="font-bold">
                                      {getTeamNameById(match.team_2_id)}
                                    </span>
                                  </div>
                                  <div className="col-span-3 text-center">
                                    <button
                                      onClick={() =>
                                        handleUpdateScore(match.id)
                                      }
                                      className="w-full md:w-auto px-4 py-1 text-sm bg-emerald-700 hover:bg-emerald-600 rounded-md transition"
                                    >
                                      Update Score
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))
              ) : (
                <p className="text-gray-400">No matches scheduled yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Admin;
