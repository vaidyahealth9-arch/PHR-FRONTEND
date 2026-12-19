import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import UploadRecord from './UploadRecord';

const mockUpload = vi.fn();
const mockReupload = vi.fn();
const mockExtract = vi.fn();
const mockConfirm = vi.fn();

vi.mock('../hooks/useApi', () => ({
  useProfiles: () => ({
    data: [{ id: '1', full_name: 'Ranju Owner' }],
  }),
  useUploadRecord: () => ({
    mutateAsync: mockUpload,
    isPending: false,
  }),
  useReuploadRecordFile: () => ({
    mutateAsync: mockReupload,
    isPending: false,
  }),
  useExtractOCR: () => ({
    mutateAsync: mockExtract,
    isPending: false,
  }),
  useConfirmOCR: () => ({
    mutateAsync: mockConfirm,
    isPending: false,
  }),
}));

vi.mock('../api/client', () => ({
  ocrApi: {
    get: vi.fn(),
  },
}));

vi.mock('../context/ProfileContext', () => ({
  useActiveProfile: () => ({
    activeProfileId: '1',
    profiles: [{ id: '1', full_name: 'Ranju Owner' }],
  }),
}));

describe('UploadRecord Part 5 flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpload.mockResolvedValue({
      data: { record_id: 99 },
    });
    mockReupload.mockResolvedValue({
      data: { record_id: 99, file_name: 'clearer.pdf', ocr_status: 'pending' },
    });
    mockExtract.mockResolvedValue({
      data: {
        status: 'completed',
        extracted_record_type: 'lab_report',
        extracted_title: 'CBC Report',
        extracted_tags: ['CBC', 'General'],
        confidence: 0.88,
      },
    });
    mockConfirm.mockResolvedValue({ data: { ok: true } });
  });

  it('uploads, extracts OCR, and confirms tags', async () => {
    const { container } = render(
      <MemoryRouter>
        <UploadRecord />
      </MemoryRouter>
    );

    const comboBoxes = screen.getAllByRole('combobox');
    fireEvent.change(comboBoxes[0], { target: { value: '1' } });

    const titleInput = screen.getAllByRole('textbox')[0];
    fireEvent.change(titleInput, { target: { value: 'CBC Report' } });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    const file = new File(['test'], 'report.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    const form = container.querySelector('form') as HTMLFormElement;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockUpload).toHaveBeenCalled();
      expect(mockExtract).toHaveBeenCalledWith('99');
      expect(screen.getByText('Extracted Data Preview')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Confirm & Save' }));

    await waitFor(() => {
      expect(mockConfirm).toHaveBeenCalledWith(
        expect.objectContaining({
          recordId: '99',
          payload: expect.objectContaining({
            record_type: 'lab_report',
          }),
        })
      );
    });
  });

  it('supports Re-check and Re-upload when OCR quality is low', async () => {
    mockExtract
      .mockResolvedValueOnce({
        data: {
          status: 'completed',
          extracted_record_type: 'lab_report',
          extracted_title: 'Blurry Report',
          extracted_tags: ['General'],
          confidence: 0.35,
          analytes: [],
        },
      })
      .mockResolvedValueOnce({
        data: {
          status: 'completed',
          extracted_record_type: 'lab_report',
          extracted_title: 'Blurry Report',
          extracted_tags: ['CBC'],
          confidence: 0.88,
          analytes: [{ analyte_name: 'Hemoglobin', value: '14.2', unit: 'g/dL', reference_range: '13-17', status: 'normal' }],
        },
      })
      .mockResolvedValueOnce({
        data: {
          status: 'completed',
          extracted_record_type: 'lab_report',
          extracted_title: 'Clearer Report',
          extracted_tags: ['CBC'],
          confidence: 0.9,
          analytes: [{ analyte_name: 'WBC', value: '6200', unit: '/cumm', reference_range: '4000-11000', status: 'normal' }],
        },
      });

    const { container } = render(
      <MemoryRouter>
        <UploadRecord />
      </MemoryRouter>
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['blur'], 'blurry.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.submit(container.querySelector('form') as HTMLFormElement);

    await waitFor(() => {
      expect(screen.getByText(/OCR quality looks low or incomplete/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Re-check/i }));
    await waitFor(() => {
      expect(mockExtract).toHaveBeenCalledWith({ recordId: '99', enhanced: true });
      expect(screen.getByDisplayValue('Hemoglobin')).toBeInTheDocument();
    });

    const reuploadInput = screen.getByLabelText('Re-upload file') as HTMLInputElement;
    fireEvent.change(reuploadInput, {
      target: { files: [new File(['clear'], 'clearer.pdf', { type: 'application/pdf' })] },
    });

    await waitFor(() => {
      expect(mockReupload).toHaveBeenCalledWith(
        expect.objectContaining({
          recordId: '99',
          formData: expect.any(FormData),
        })
      );
      expect(screen.getByDisplayValue('WBC')).toBeInTheDocument();
    });
  });
});
