import React from 'react';
import { VideoTile } from './VideoTile';
import { useAppStore } from '../../store/useAppStore';
import { getGridTemplateColumns } from '../../utils/grid';

export function VideoGrid() {
  const videos = useAppStore((s) => s.videos);

  if (videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-slate-400 font-medium">No videos in the grid</p>
        <p className="text-slate-600 text-sm mt-1">Go back to the dashboard to add videos.</p>
      </div>
    );
  }

  const gridTemplateColumns = getGridTemplateColumns(videos.length);

  return (
    <div
      className="w-full p-3 sm:p-4"
      style={{
        display: 'grid',
        gridTemplateColumns,
        gap: '12px',
        alignItems: 'start',
      }}
      role="list"
      aria-label={`Video grid with ${videos.length} video${videos.length !== 1 ? 's' : ''}`}
    >
      {videos.map((entry) => (
        <div key={entry.id} role="listitem">
          <VideoTile entry={entry} />
        </div>
      ))}
    </div>
  );
}
