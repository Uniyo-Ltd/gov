'use client';

import { getTransactions } from '@/lib/db';
import type { FilterState, MP, Transaction } from '@/lib/types';
import React, { useEffect, useRef, useState } from 'react';
import { Tree } from 'react-tree-graph';
import 'react-tree-graph/dist/style.css';
import LoadingSpinner from './LoadingSpinner';

interface TaxFlowVisualizationProps {
  filters: FilterState;
  onMPSelect: (mpId: number) => void;
  currentMP: MP | null;
}

interface TreeNode {
  name: string;
  id: string;
  children?: TreeNode[];
  type?: 'taxpayer' | 'president' | 'mp' | 'company';
  amount?: number;
}

const TaxFlowVisualization: React.FC<TaxFlowVisualizationProps> = ({ filters, onMPSelect, currentMP }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [treeData, setTreeData] = useState<TreeNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  // Format currency for display
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  // Load transaction data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await getTransactions(filters);
        setTransactions(data);
        
        // Process the data
        const treeRoot: TreeNode = {
          name: 'Mokesčių mokėtojai',
          id: 'taxpayers',
          type: 'taxpayer',
          children: [
            {
              name: 'Prezidentas',
              id: 'president',
              type: 'president',
              amount: data.reduce((sum, t) => sum + t.amount, 0),
              children: []
            }
          ]
        };
        
        // Group transactions by MP
        const mpGroups: Record<string, Transaction[]> = {};
        data.forEach(transaction => {
          const mpId = transaction.mp_id.toString();
          if (!mpGroups[mpId]) {
            mpGroups[mpId] = [];
          }
          mpGroups[mpId].push(transaction);
        });
        
        // Add MPs to the president's children
        Object.entries(mpGroups).forEach(([mpId, mpTransactions]) => {
          const mp = mpTransactions[0].mp;
          const mpNode: TreeNode = {
            name: mp.name,
            id: `mp-${mpId}`,
            type: 'mp',
            amount: mpTransactions.reduce((sum, t) => sum + t.amount, 0),
            children: []
          };
          
          // Group transactions by company for this MP
          const companyGroups: Record<string, Transaction[]> = {};
          mpTransactions.forEach(transaction => {
            const companyId = transaction.company_id.toString();
            if (!companyGroups[companyId]) {
              companyGroups[companyId] = [];
            }
            companyGroups[companyId].push(transaction);
          });
          
          // Add companies to the MP's children
          Object.entries(companyGroups).forEach(([companyId, companyTransactions]) => {
            const company = companyTransactions[0].company;
            mpNode.children?.push({
              name: company.name,
              id: `company-${companyId}`,
              type: 'company',
              amount: companyTransactions.reduce((sum, t) => sum + t.amount, 0)
            });
          });
          
          // Add MP to president's children
          if (treeRoot.children?.[0].children) {
            treeRoot.children[0].children.push(mpNode);
          }
        });
        
        setTreeData(treeRoot);
        
      } catch (error) {
        console.error('Failed to load transactions:', error);
        setError('Nepavyko užkrauti duomenų. Bandykite dar kartą vėliau.');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [filters]);
  
  // Update dimensions when container resizes
  useEffect(() => {
    if (!containerRef.current) return;
    
    const updateDimensions = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        setDimensions({ width, height: Math.max(height, 600) });
      }
    };
    
    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);
  
  // Handle node click
  const handleNodeClick = (node: TreeNode, evt: React.MouseEvent) => {
    setSelectedNode(node.id);
    
    // Add animation feedback for click
    if (evt.target instanceof SVGElement) {
      const target = evt.target;
      // Apply a subtle pulse animation
      target.style.animation = 'none';
      void target.offsetWidth; // Force reflow
      target.style.animation = 'pulse-slow 0.5s ease-in-out';
    }
    
    // If it's an MP node, notify parent
    if (node.type === 'mp') {
      const mpId = node.id.replace('mp-', '');
      const mp = transactions.find(t => t.mp_id.toString() === mpId)?.mp || null;
      if (mp) {
        onMPSelect(mp.id);
      }
    } else {
      onMPSelect(0);
    }
  };
  
  // Get appropriate color based on node type
  const getNodeColor = (type?: string) => {
    switch (type) {
      case 'taxpayer': return '#4ade80'; // neon-green
      case 'president': return '#f472b6'; // neon-pink
      case 'mp': return '#3b82f6'; // neon-blue
      case 'company': return '#a855f7'; // neon-purple
      default: return '#a3e635';
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner />
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center h-96 flex flex-col items-center justify-center">
        <p className="text-red-400 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400"
        >
          Bandyti dar kartą
        </button>
      </div>
    );
  }
  
  if (!treeData) {
    return (
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 text-center h-96 flex flex-col items-center justify-center">
        <p className="text-blue-400">Nerasta duomenų pagal pasirinktus filtrus</p>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col" ref={containerRef}>
      <h2 className="text-xl font-bold mb-4">Mokesčių srautų vizualizacija</h2>
      
      <div className="flex-1 relative">
        <div className="absolute inset-0">
          <Tree
            data={treeData}
            height={dimensions.height}
            width={dimensions.width}
            svgProps={{
              className: 'tree-graph'
            }}
            nodeProps={{
              r: 15,
              onClick: handleNodeClick
            }}
            textProps={{
              dy: -20,
              textAnchor: 'middle',
              className: 'text-sm text-white'
            }}
            gProps={{
              className: (node: TreeNode) => `node ${node.type} ${selectedNode === node.id ? 'selected' : ''}`
            }}
            nodeShape={
              (node: TreeNode) => {
                const color = getNodeColor(node.type);
                const isSelected = selectedNode === node.id;
                const radius = node.type === 'taxpayer' ? 25 : node.type === 'president' ? 20 : 15;
                
                return (
                  <g>
                    {/* Main circle */}
                    <circle 
                      r={radius}
                      fill={color}
                      fillOpacity={0.2}
                      stroke={color}
                      strokeWidth={isSelected ? 3 : 2}
                      className={isSelected ? 'animate-pulse-slow' : ''}
                    />
                    
                    {/* Lithuania flag colors for selected nodes */}
                    {isSelected && (
                      <>
                        <circle 
                          r={radius + 5}
                          fill="none"
                          stroke={node.type === 'taxpayer' ? '#FFB915' : 
                                 node.type === 'president' ? '#C1272D' : 
                                 node.type === 'mp' ? '#006A44' : '#1E88E5'}
                          strokeWidth={1}
                          strokeDasharray="3,3"
                          className="animate-spin-slow"
                          style={{ animationDuration: '20s' }}
                        />
                      </>
                    )}
                    
                    {/* Node icon */}
                    <text
                      dy={5}
                      textAnchor="middle"
                      fill="white"
                      fontSize={12}
                    >
                      {node.type === 'taxpayer' ? '💰' : 
                       node.type === 'president' ? '👑' : 
                       node.type === 'mp' ? '🏛️' : '🏢'}
                    </text>
                    
                    {/* Amount for selected node */}
                    {node.amount && isSelected && (
                      <>
                        <text
                          dy={30}
                          textAnchor="middle"
                          fill="white"
                          fontSize={10}
                          fontWeight="bold"
                        >
                          {formatCurrency(node.amount)}
                        </text>
                        
                        {/* Euro flow animations for selected node */}
                        {(node.type === 'mp' || node.type === 'president') && (
                          <>
                            <text className="money-particle animate-euro-flow" style={{ animationDelay: '0s' }} x={radius * 0.8} y={-radius * 0.5}>€</text>
                            <text className="money-particle animate-euro-flow" style={{ animationDelay: '0.5s' }} x={radius * 0.5} y={radius * 0.8}>€</text>
                            <text className="money-particle animate-euro-flow" style={{ animationDelay: '1s' }} x={-radius * 0.7} y={radius * 0.6}>€</text>
                          </>
                        )}
                      </>
                    )}
                  </g>
                );
              }
            }
            pathProps={{
              className: 'path',
              strokeWidth: 2,
            }}
            pathFunc="diagonal"
          />
        </div>
      </div>
      
      {/* Legend */}
      <div className="mt-4 flex flex-wrap justify-center gap-4 p-4 bg-glass-dark/30 rounded-lg">
        <div className="flex items-center">
          <span className="w-3 h-3 rounded-full bg-neon-green mr-2"></span>
          <span>Mokesčių mokėtojai</span>
        </div>
        <div className="flex items-center">
          <span className="w-3 h-3 rounded-full bg-neon-pink mr-2"></span>
          <span>Prezidentas</span>
        </div>
        <div className="flex items-center">
          <span className="w-3 h-3 rounded-full bg-neon-blue mr-2"></span>
          <span>Seimo nariai</span>
        </div>
        <div className="flex items-center">
          <span className="w-3 h-3 rounded-full bg-neon-purple mr-2"></span>
          <span>Įmonės</span>
        </div>
      </div>
      
      {/* Node Details */}
      {selectedNode && (
        <div className="mt-4 p-4 bg-glass-dark/30 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">
            {selectedNode === 'taxpayers' ? 'Mokesčių mokėtojai' :
            selectedNode === 'president' ? 'Prezidentas' :
            selectedNode.startsWith('mp-') ? 'Seimo narys' :
            selectedNode.startsWith('company-') ? 'Įmonė' : 'Detaliau'}
          </h3>
          
          {selectedNode.startsWith('mp-') && (
            <div>
              <p className="mb-2">
                {transactions.find(t => `mp-${t.mp_id}` === selectedNode)?.mp.name}
              </p>
              <p className="text-sm text-gray-400 mb-1">
                Partija: {transactions.find(t => `mp-${t.mp_id}` === selectedNode)?.mp.party}
              </p>
              <p className="text-sm text-gray-400">
                Iš viso mokesčių: {formatCurrency(
                  transactions
                    .filter(t => `mp-${t.mp_id}` === selectedNode)
                    .reduce((sum, t) => sum + t.amount, 0)
                )}
              </p>
            </div>
          )}
          
          {selectedNode.startsWith('company-') && (
            <div>
              <p className="mb-2">
                {transactions.find(t => `company-${t.company_id}` === selectedNode)?.company.name}
              </p>
              <p className="text-sm text-gray-400 mb-1">
                Sektorius: {transactions.find(t => `company-${t.company_id}` === selectedNode)?.company.sector.name}
              </p>
              <p className="text-sm text-gray-400">
                Iš viso mokesčių: {formatCurrency(
                  transactions
                    .filter(t => `company-${t.company_id}` === selectedNode)
                    .reduce((sum, t) => sum + t.amount, 0)
                )}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TaxFlowVisualization; 