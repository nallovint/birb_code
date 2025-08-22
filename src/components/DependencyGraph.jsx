import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from 'dagre';

export default function DependencyGraph({ analysis, theme }) {
  const [hoveredNode, setHoveredNode] = useState(null);
  const [showFunctions, setShowFunctions] = useState(true);
  const [showFileImports, setShowFileImports] = useState(true);
  const [showFunctionCalls, setShowFunctionCalls] = useState(true);
  const [showContains, setShowContains] = useState(true);

  // Generate graph data for React Flow
  const graphData = useMemo(() => {
    if (!analysis || !analysis.fileStructure) {
      return { nodes: [], edges: [] };
    }

    const nodes = [];
    const edges = [];
    const fileColors = new Map();
    const functionNodes = new Map();
    const processedNodes = new Set();
    let colorIndex = 0;

    // Color palette for different files
    const colorPalette = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#06B6D4', '#F97316', '#EC4899', '#84CC16', '#6366F1',
      '#F472B6', '#A78BFA', '#34D399', '#FBBF24', '#60A5FA'
    ];

    const getFileColor = (filePath) => {
      if (fileColors.has(filePath)) {
        return fileColors.get(filePath);
      }
      const color = colorPalette[colorIndex % colorPalette.length];
      colorIndex++;
      fileColors.set(filePath, color);
      return color;
    };

    // Process file structure and create file nodes
    const processFileStructure = (items, parentPath = '') => {
      items.forEach(item => {
        const fullPath = parentPath ? `${parentPath}/${item.name}` : item.name;
        
        if (processedNodes.has(fullPath)) return;
        processedNodes.add(fullPath);
        
        if (item.type === 'file') {
          const color = getFileColor(item.path);
          const node = {
            id: fullPath,
            data: { 
              label: item.name,
              type: 'file',
              path: item.path,
              extension: item.extension,
              fileSize: item.size,
              color: color
            },
            position: { x: 0, y: 0 }, // Will be set by layout
            style: {
              background: color,
              border: `2px solid ${color}`,
              borderRadius: '8px',
              width: 200,
              height: 60,
              fontSize: '12px',
              fontWeight: 'bold',
              color: '#ffffff'
            },
            type: 'default',
            draggable: true
          };
          nodes.push(node);
        } else if (item.type === 'directory' && item.children) {
          const node = {
            id: fullPath,
            data: { 
              label: item.name,
              type: 'directory',
              path: item.path
            },
            position: { x: 0, y: 0 },
            style: {
              background: '#6B7280',
              border: '2px solid #6B7280',
              borderRadius: '50%',
              width: 120,
              height: 120,
              fontSize: '11px',
              color: '#ffffff'
            },
            type: 'default',
            draggable: true
          };
          nodes.push(node);
          processFileStructure(item.children, fullPath);
        }
      });
    };

    processFileStructure(analysis.fileStructure);

    // Add function nodes
    if (showFunctions && analysis.functionIndex && analysis.functionIndex.functions) {
      analysis.functionIndex.functions.forEach(func => {
        const functionId = `${func.file}:${func.name}`;
        if (processedNodes.has(functionId)) return;
        processedNodes.add(functionId);
        
        const parentFile = nodes.find(n => n.data.path === func.file);
        if (parentFile) {
          const functionNode = {
            id: functionId,
            data: { 
              label: func.name,
              type: 'function',
              path: func.file,
              language: func.language,
              line: func.line,
              parentFile: func.file,
              color: parentFile.data.color
            },
            position: { x: 0, y: 0 },
            style: {
              background: parentFile.data.color,
              border: `1px solid ${parentFile.data.color}`,
              borderRadius: '50%',
              width: 80,
              height: 80,
              fontSize: '9px',
              color: '#ffffff'
            },
            type: 'default',
            draggable: true
          };
          
          nodes.push(functionNode);
          functionNodes.set(functionId, functionNode);

          // Link function to parent file
          if (showContains) {
            edges.push({
              id: `contains-${functionId}`,
              source: parentFile.id,
              target: functionId,
              type: 'smoothstep',
              animated: false,
              style: { stroke: '#6B7280', strokeWidth: 1 },
              label: 'contains'
            });
          }
        }
      });

      // Add function-to-function calls
      if (showFunctionCalls && analysis.functionIndex.interconnectivity) {
        Object.entries(analysis.functionIndex.interconnectivity).forEach(([funcName, connectivity]) => {
          const sourceFunctionId = `${connectivity.file}:${funcName}`;
          const sourceFunction = functionNodes.get(sourceFunctionId);
          
          if (sourceFunction && connectivity.calls) {
            connectivity.calls.forEach(calledFunc => {
              const calledFunction = analysis.functionIndex.functions.find(f => f.name === calledFunc);
              if (calledFunction) {
                const targetFunctionId = `${calledFunction.file}:${calledFunction.name}`;
                const targetFunction = functionNodes.get(targetFunctionId);
                
                if (targetFunction) {
                  edges.push({
                    id: `calls-${sourceFunctionId}-${targetFunctionId}`,
                    source: sourceFunctionId,
                    target: targetFunctionId,
                    type: 'smoothstep',
                    animated: true,
                    style: { stroke: '#F59E0B', strokeWidth: 2, strokeDasharray: '5,5' },
                    label: 'calls'
                  });
                }
              }
            });
          }
        });
      }
    }

    // Add file import links
    if (showFileImports && analysis.fileContents) {
      Object.entries(analysis.fileContents).forEach(([filePath, content]) => {
        if (content.imports) {
          content.imports.forEach(importPath => {
            const targetNode = nodes.find(node => 
              node.data.path === importPath || 
              node.data.path.endsWith(importPath) ||
              node.data.path.includes(importPath.replace(/\./g, '/'))
            );
            
            if (targetNode) {
              edges.push({
                id: `imports-${filePath}-${targetNode.id}`,
                source: filePath,
                target: targetNode.id,
                type: 'smoothstep',
                animated: false,
                style: { stroke: '#EF4444', strokeWidth: 3 },
                label: 'imports'
              });
            }
          });
        }
      });
    }

    return { nodes, edges };
  }, [analysis, showFunctions, showFileImports, showFunctionCalls, showContains]);

  // Dagre layout configuration
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  const NODE_WIDTH = 200;
  const NODE_HEIGHT = 60;

  function getLayoutedElements(nodes, edges) {
    dagreGraph.setGraph({ 
      rankdir: 'TB', 
      marginx: 50, 
      marginy: 50,
      nodesep: 100,
      edgesep: 50,
      ranksep: 150
    });

    // Clear the graph
    dagreGraph.nodes().forEach(n => dagreGraph.removeNode(n));

    // Add nodes to dagre
    nodes.forEach((node) => {
      const width = node.style?.width || NODE_WIDTH;
      const height = node.style?.height || NODE_HEIGHT;
      dagreGraph.setNode(node.id, { width, height });
    });

    // Add edges to dagre
    edges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    // Calculate layout
    dagre.layout(dagreGraph);

    // Apply layout to nodes
    const layoutedNodes = nodes.map((node) => {
      const { x, y } = dagreGraph.node(node.id);
      return {
        ...node,
        position: { x: x - (node.style?.width || NODE_WIDTH) / 2, y: y - (node.style?.height || NODE_HEIGHT) / 2 },
      };
    });

    return { nodes: layoutedNodes, edges };
  }

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Apply layout when graph data changes
  useEffect(() => {
    if (graphData.nodes.length > 0) {
      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
        graphData.nodes,
        graphData.edges
      );
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
    }
  }, [graphData, setNodes, setEdges]);

  // Event handlers
  const onNodeClick = useCallback((event, node) => {
    setHoveredNode(node.data);
  }, []);

  const onNodeMouseEnter = useCallback((event, node) => {
    setHoveredNode(node.data);
  }, []);

  const onNodeMouseLeave = useCallback(() => {
    setHoveredNode(null);
  }, []);

  const onConnect = useCallback(
    (connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  );

  // Theme-specific styles
  const getThemeStyles = () => {
    if (theme === 'dark') {
      return {
        container: 'bg-darkBg-800 border-darkBlue-600',
        controls: 'bg-darkBg-700 border-darkBlue-600',
        button: 'bg-darkBlue-600 hover:bg-darkBlue-500 text-white',
        text: 'text-white',
        subtitle: 'text-darkBlue-300'
      };
    } else {
      return {
        container: 'bg-white border-forest-200',
        controls: 'bg-forest-50 border-forest-200',
        button: 'bg-forest-600 hover:bg-forest-500 text-white',
        text: 'text-bark-900',
        subtitle: 'text-bark-600'
      };
    }
  };

  const styles = getThemeStyles();

  if (!analysis || !analysis.fileStructure) {
    return (
      <div className={`${styles.container} rounded-lg border p-8 text-center`}>
        <p className={styles.subtitle}>No analysis data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className={`text-lg font-medium ${styles.text}`}>
            Dependency Graph ({nodes.length} nodes, {edges.length} connections)
          </h3>
          <p className={styles.subtitle}>
            Interactive hierarchical visualization of file relationships and dependencies
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className={`${styles.controls} rounded-lg border p-4`}>
        <h4 className={`font-medium ${styles.text} mb-3`}>Filters</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showFunctions}
              onChange={(e) => setShowFunctions(e.target.checked)}
              className="rounded"
            />
            <span className={`text-sm ${styles.subtitle}`}>Show Functions</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showFileImports}
              onChange={(e) => setShowFileImports(e.target.checked)}
              className="rounded"
            />
            <span className={`text-sm ${styles.subtitle}`}>File Imports</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showFunctionCalls}
              onChange={(e) => setShowFunctionCalls(e.target.checked)}
              className="rounded"
            />
            <span className={`text-sm ${styles.subtitle}`}>Function Calls</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showContains}
              onChange={(e) => setShowContains(e.target.checked)}
              className="rounded"
            />
            <span className={`text-sm ${styles.subtitle}`}>Contains/Belongs To</span>
          </label>
        </div>
      </div>

      {/* Legend */}
      <div className={`${styles.controls} rounded-lg border p-4`}>
        <h4 className={`font-medium ${styles.text} mb-3`}>Legend</h4>
        
        {/* Node Types */}
        <div className="mb-4">
          <h5 className={`font-medium ${styles.text} mb-2`}>Node Types</h5>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-500 border-2 border-blue-500 shadow-md"></div>
              <span className={`text-sm ${styles.subtitle} font-medium`}>Files (Rectangles)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-gray-500 border border-gray-500 shadow-sm"></div>
              <span className={`text-sm ${styles.subtitle}`}>Directories (Circles)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-300 border border-blue-300"></div>
              <span className={`text-sm ${styles.subtitle}`}>Functions (Small Circles)</span>
            </div>
          </div>
        </div>
        
        {/* Connection Types */}
        <div>
          <h5 className={`font-medium ${styles.text} mb-2`}>Connection Types</h5>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500"></div>
              <span className={`text-sm ${styles.subtitle}`}>File Imports (Thick)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-orange-500" style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 2px, #F59E0B 2px, #F59E0B 4px)' }}></div>
              <span className={`text-sm ${styles.subtitle}`}>Function Calls (Dashed)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-500"></div>
              <span className={`text-sm ${styles.subtitle}`}>Contains/Belongs To (Thin)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Graph Container */}
      <div className={`${styles.container} rounded-lg border overflow-hidden`} style={{ height: '600px' }}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            onNodeMouseEnter={onNodeMouseEnter}
            onNodeMouseLeave={onNodeMouseLeave}
            onConnect={onConnect}
            fitView
            attributionPosition="bottom-left"
            style={{ background: theme === 'dark' ? '#1f2937' : '#ffffff' }}
          >
            <Background gap={20} size={1} color={theme === 'dark' ? '#374151' : '#e5e7eb'} />
            <Controls />
          </ReactFlow>
        </ReactFlowProvider>
      </div>

      {/* Node Info Panel */}
      {hoveredNode && (
        <div className={`${styles.controls} rounded-lg border p-4`}>
          <h4 className={`font-medium ${styles.text} mb-2`}>Node Information</h4>
          <div className="space-y-1">
            <p className={`text-sm ${styles.subtitle}`}>
              <span className="font-medium">Name:</span> {hoveredNode.label}
            </p>
            <p className={`text-sm ${styles.subtitle}`}>
              <span className="font-medium">Path:</span> {hoveredNode.path}
            </p>
            <p className={`text-sm ${styles.subtitle}`}>
              <span className="font-medium">Type:</span> {hoveredNode.type}
            </p>
            {hoveredNode.type === 'file' && (
              <>
                <p className={`text-sm ${styles.subtitle}`}>
                  <span className="font-medium">Extension:</span> {hoveredNode.extension}
                </p>
                <p className={`text-sm ${styles.subtitle}`}>
                  <span className="font-medium">Size:</span> {(hoveredNode.fileSize / 1024).toFixed(1)} KB
                </p>
              </>
            )}
            {hoveredNode.type === 'function' && (
              <>
                <p className={`text-sm ${styles.subtitle}`}>
                  <span className="font-medium">Language:</span> {hoveredNode.language}
                </p>
                <p className={`text-sm ${styles.subtitle}`}>
                  <span className="font-medium">Line:</span> {hoveredNode.line}
                </p>
                <p className={`text-sm ${styles.subtitle}`}>
                  <span className="font-medium">File:</span> {hoveredNode.parentFile}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
