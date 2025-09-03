import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import { motion, AnimatePresence } from "framer-motion";

const Leaderboard = () => {
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("leaderboard")
          .select("*")
          .order("points", { ascending: false })
          .order("wins", { ascending: false });

        if (error) throw error;
        setLeaderboardData(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();

    const channel = supabase
      .channel("leaderboard_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leaderboard" },
        (payload) => {
          fetchLeaderboard();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (loading) {
    return (
      <div className="text-center text-lg text-gray-300">
        Loading Leaderboard...
      </div>
    );
  }

  if (error) {
    return <div className="text-center text-red-400">Error: {error}</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <motion.h1
        className="text-4xl sm:text-5xl font-bold text-center mb-8 text-emerald-400"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        Tournament Leaderboard
      </motion.h1>

      <div className="bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
        {/* Table Header - Updated with 'G' column */}
        <div className="grid grid-cols-12 gap-4 px-6 py-4 font-bold text-emerald-300 border-b border-gray-700">
          <div className="col-span-1 text-center">#</div>
          <div className="col-span-4">Team</div>{" "}
          {/* Adjusted from col-span-5 */}
          <div className="col-span-1 text-center">P</div>
          <div className="col-span-1 text-center">W</div>
          <div className="col-span-1 text-center">D</div>
          <div className="col-span-1 text-center">L</div>
          <div className="col-span-1 text-center">G</div> {/* New Column */}
          <div className="col-span-2 text-center">Pts</div>
        </div>

        {/* Table Body - Updated with 'goals_scored' data */}
        <AnimatePresence>
          {leaderboardData.length > 0 ? (
            leaderboardData.map((team, index) => (
              <motion.div
                key={team.team_id}
                layoutId={team.team_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, type: "spring" }}
                className="grid grid-cols-12 gap-4 items-center px-6 py-4 border-b border-gray-700 last:border-b-0 hover:bg-gray-700/50 transition-colors duration-200"
              >
                <div className="col-span-1 text-center font-semibold text-gray-300">
                  {index + 1}
                </div>
                <div className="col-span-4 font-bold">{team.team_name}</div>{" "}
                {/* Adjusted from col-span-5 */}
                <div className="col-span-1 text-center text-gray-300">
                  {team.played}
                </div>
                <div className="col-span-1 text-center text-gray-300">
                  {team.wins}
                </div>
                <div className="col-span-1 text-center text-gray-300">
                  {team.draws}
                </div>
                <div className="col-span-1 text-center text-gray-300">
                  {team.losses}
                </div>
                <div className="col-span-1 text-center text-gray-300">
                  {team.goals_scored}
                </div>{" "}
                {/* New Data */}
                <div className="col-span-2 text-center font-bold text-xl text-emerald-400">
                  {team.points}
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-10 text-gray-400">
              No matches have been scored yet.
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Leaderboard;
