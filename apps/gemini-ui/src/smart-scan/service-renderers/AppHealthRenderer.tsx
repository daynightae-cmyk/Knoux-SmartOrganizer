/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-08 — App Health Review Renderer
 */

import React from 'react';
import { Grid, ExternalLink } from 'lucide-react';
import {
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  type ScanServiceRendererProps,
} from './service-props';

export const AppHealthRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  status,
  onNavigateToWorkspace,
}) => {
  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center justify-between border-b border-[#143058] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
            <Grid className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white">
                {isArabic ? 'مراجعة صحة البرامج والتطبيقات' : 'Application Health & Unused Software Audit'}
              </h3>
              <READ_ONLY_BADGE />
            </div>
            <p className="text-[11px] text-slate-400">
              {isArabic
                ? 'يقرأ هذا القسم من مساحة عمل التطبيقات نفسها'
                : 'Reads the dedicated Applications workspace for the measured inventory'}
            </p>
          </div>
        </div>

        {onNavigateToWorkspace && (
          <button
            onClick={() => onNavigateToWorkspace('applications')}
            className="px-3 py-1.5 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 border border-blue-400/40 text-xs font-bold text-blue-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <span>Applications Hub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />

      <ReadOnlyFooter isArabic={isArabic} />
    </div>
  );
};
