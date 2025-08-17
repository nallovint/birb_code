import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';

export default function ProjectSelector() {
  const { projects, loadProject, deleteProject, setPassword } = useApp();
  const [password, setPasswordState] = useState('');
  const [loadingProject, setLoadingProject] = useState(null);

  const handleLoadProject = async (projectId) => {
    if (!password) {
      alert('Please enter your password to load the project');
      return;
    }

    setLoadingProject(projectId);
    try {
      const projectData = await loadProject(projectId, password);
      if (projectData) {
        setPassword(password);
        const project = projects[projectId];
        if (project) {
          console.log(`✅ Successfully loaded project: ${project.name}`);
        }
      } else {
        alert('❌ Incorrect password or project could not be loaded. Please check your password and try again.');
      }
    } catch (error) {
      alert('❌ Error loading project: ' + error.message);
    } finally {
      setLoadingProject(null);
    }
  };

  const handleDeleteProject = (projectId, projectName) => {
    if (confirm(`Are you sure you want to delete "${projectName}"?`)) {
      deleteProject(projectId);
    }
  };

  const sortedProjects = Object.values(projects).sort((a, b) => 
    new Date(b.lastAccessed) - new Date(a.lastAccessed)
  );

  return (
    <div>
      {/* Password Input */}
      <div className="mb-6">
        <label htmlFor="password" className="block text-sm font-medium text-dark-200 mb-2">
          🔐 Enter your password to unlock saved projects
        </label>
        <div className="flex gap-3">
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPasswordState(e.target.value)}
            placeholder="Enter your encryption password"
            className="input flex-1"
          />
          <button
            onClick={() => {
              if (password) {
                const firstProject = sortedProjects[0];
                if (firstProject) {
                  handleLoadProject(firstProject.id);
                }
              }
            }}
            disabled={!password}
            className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Unlock
          </button>
        </div>
        <p className="text-xs text-dark-400 mt-2">
          This is the password you used when saving the projects
        </p>
      </div>

      {/* Projects Grid - Only show if password is entered */}
      {password && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-white">Your Saved Projects</h3>
            <span className="text-sm text-dark-400">{sortedProjects.length} project{sortedProjects.length !== 1 ? 's' : ''}</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedProjects.map((project) => (
              <div
                key={project.id}
                className="bg-dark-700 border border-dark-600 rounded-lg p-4 hover:border-primary-500 hover:border-opacity-50 transition-all duration-200 cursor-pointer"
                onClick={() => handleLoadProject(project.id)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-medium text-white truncate">{project.name}</h3>
                      <p className="text-xs text-dark-400 capitalize">{project.type}</p>
                    </div>
                  </div>
                </div>

                {project.repoUrl && (
                  <p className="text-sm text-dark-400 mb-3 truncate" title={project.repoUrl}>
                    {project.repoUrl}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <div className="text-xs text-dark-400">
                    Last accessed: {new Date(project.lastAccessed).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteProject(project.id, project.name);
                      }}
                      className="text-dark-400 hover:text-red-400 transition-colors p-1"
                      title="Delete project"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                    {loadingProject === project.id && (
                      <div className="flex items-center gap-2 text-primary-400">
                        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm">Loading...</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-dark-600">
                  <div className="text-xs text-dark-400">
                    💡 Click anywhere on this card to load the project
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {password && sortedProjects.length === 0 && (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-dark-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No saved projects found</h3>
          <p className="text-dark-400">Either no projects are saved, or the password is incorrect</p>
          <div className="mt-4">
            <button
              onClick={() => setPasswordState('')}
              className="btn btn-secondary btn-sm"
            >
              Try Different Password
            </button>
          </div>
        </div>
      )}
      
      {!password && (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-dark-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-white mb-2">Enter Password to Continue</h3>
          <p className="text-dark-400">Enter your encryption password to view saved projects</p>
        </div>
      )}
    </div>
  );
}
