import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import SharedReport from './SharedReport';
import apiClient from '../api/client';

vi.mock('../api/client', () => ({
  default: {
    get: vi.fn(),
  },
}));

describe('SharedReport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('groups key findings by test_name when 2 or more named tests exist', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        record: {
          id: 2000000042,
          title: 'CBC, LFT',
          record_type: 'lab_report',
          issued_date: '2026-12-15',
          source_facility: 'Vaidya LIMS',
        },
        summary: {
          title: 'CBC, LFT',
          summary_text: 'Report summary text',
          key_findings: [
            {
              analyte: 'Hemoglobin',
              value: 11.2,
              unit: 'g/dL',
              status: 'low',
              clinical_note: 'Reference range: 13.0 - 17.0',
              test_name: 'Complete Blood Count',
            },
            {
              analyte: 'WBC Count',
              value: 6500,
              unit: '/uL',
              status: 'normal',
              clinical_note: 'Reference range: 4000 - 11000',
              test_name: 'Complete Blood Count',
            },
            {
              analyte: 'SGOT (AST)',
              value: 48,
              unit: 'U/L',
              status: 'high',
              clinical_note: 'Reference range: 0 - 40',
              test_name: 'Liver Function Test',
            },
          ],
        },
        shared_by: 'Test User',
      },
    });

    render(
      <MemoryRouter initialEntries={['/share/test-token']}>
        <Routes>
          <Route path="/share/:token" element={<SharedReport />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Complete Blood Count')).toBeInTheDocument();
      expect(screen.getByText('Liver Function Test')).toBeInTheDocument();
    });

    expect(screen.getByText('2 parameters')).toBeInTheDocument();
    expect(screen.getByText('1 parameter')).toBeInTheDocument();
    expect(screen.getByText('Hemoglobin')).toBeInTheDocument();
    expect(screen.getByText('SGOT (AST)')).toBeInTheDocument();
  });
});
