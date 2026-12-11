import React, { useCallback, useEffect, useState } from 'react';
import { Project, Document } from '@/types/api';
import api from '@/lib/api';
import { convertTextToFile } from '@/lib/utils';
import { ProjectHeader } from '@/components/projects';
import { InputPanel } from './InputPanel';
import { DocumentList } from './DocumentList';
import { ProcessingPipeline } from './ProcessingPipeline';
import { ResultsPanel } from './ResultsPanel';
import { Loading } from '@/components/ui';

interface WorkspaceLayoutProps {
  project: Project;
  onProjectDeleted: () => void;
  onProjectUpdated: (project: Project) => void;
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  project,
  onProjectDeleted,
  onProjectUpdated,
}) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [resultsRefreshKey, setResultsRefreshKey] = useState(0);
  const [error, setError] = useState('');

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocuments(true);
    setError('');

    try {
      const data = await api.documents.list(project.id);
      setDocuments(data.documents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents');
    } finally {
      setIsLoadingDocuments(false);
    }
  }, [project.id]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleTextSubmit = async (text: string) => {
    setIsUploading(true);
    setError('');

    try {
      // Convert text to file
      const file = convertTextToFile(text, 'requirements.txt');

      // Upload file
      await api.documents.upload(project.id, file);
      await loadDocuments();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload text');
      return false;
    } finally {
      setIsUploading(false);
    }
  };

  const handleFilesSelected = async (files: File[]) => {
    setIsUploading(true);
    setError('');

    const failures: string[] = [];
    try {
      for (const file of files) {
        try {
          await api.documents.upload(project.id, file);
        } catch (err) {
          const reason = err instanceof Error ? err.message : 'Upload failed';
          failures.push(`${file.name}: ${reason}`);
        }
      }
      await loadDocuments();
      if (failures.length) setError(failures.join('\n'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = async (documentId: number) => {
    if (!confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      await api.documents.delete(project.id, documentId);
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    }
  };

  const handlePipelineComplete = async () => {
    try {
      const updatedProject = await api.projects.get(project.id);
      setResultsRefreshKey((key) => key + 1);
      onProjectUpdated(updatedProject);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh generated plan');
    }
  };

  const hasExtraction = Boolean(project.extraction_result);

  return (
    <div className="flex h-full flex-col">
      <ProjectHeader project={project} onDeleted={onProjectDeleted} />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          {error && (
            <div role="alert" className="mb-6 whitespace-pre-line rounded-lg border border-error/30 bg-error-soft p-4 text-sm text-error">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Left Column: Input and Documents */}
            <div className="lg:col-span-2 space-y-6">
              <InputPanel
                onTextSubmit={handleTextSubmit}
                onFilesSelected={handleFilesSelected}
                isLoading={isUploading}
              />

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-ink">
                      Source Documents
                    </h3>
                    <p className="text-sm text-ink-faint">
                      {documents.length} uploaded {documents.length === 1 ? 'file' : 'files'}
                    </p>
                  </div>
                </div>
                {isLoadingDocuments ? (
                  <Loading message="Loading documents..." />
                ) : (
                  <DocumentList
                    documents={documents}
                    onDelete={handleDeleteDocument}
                  />
                )}
              </div>
            </div>

            {/* Right Column: Pipeline */}
            <div className="lg:col-span-1">
              <ProcessingPipeline
                projectId={project.id}
                hasDocuments={documents.length > 0}
                isExtracted={hasExtraction}
                onComplete={handlePipelineComplete}
              />
            </div>
          </div>

          {/* Results Panel - Show after extraction is complete */}
          {hasExtraction && (
            <div className="mt-8">
              <ResultsPanel
                key={project.id}
                project={project}
                refreshKey={resultsRefreshKey}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
