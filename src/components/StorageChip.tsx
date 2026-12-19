import React from 'react';
import { common } from '../i18n/common.ts';
import { useText } from '../i18n/context.tsx';
import { Icon } from './ui.tsx';

export type StorageStatus = 'local' | 'syncing' | 'synced' | 'error';

/** Honest indicator of where the journal is stored. */
export const StorageChip: React.FC<{ status: StorageStatus }> = ({ status }) => {
  const c = useText(common);
  const config = {
    local: { icon: 'smartphone', text: c.storageLocal, tone: 'text-muted' },
    syncing: { icon: 'sync', text: c.storageSyncing, tone: 'text-brand' },
    synced: { icon: 'cloud_done', text: c.storageCloud, tone: 'text-ok' },
    error: { icon: 'cloud_off', text: c.storageError, tone: 'text-danger' },
  }[status];
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-soft/80 border border-line ${config.tone}`} role="status">
      <Icon name={config.icon} className={`text-[14px] ${status === 'syncing' ? 'animate-spin' : ''}`} />
      <span className="text-[11px] uppercase tracking-wider font-semibold">{config.text}</span>
    </div>
  );
};
