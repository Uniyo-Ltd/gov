'use client';

import { getMPs, getTransactions, initDB } from '@/lib/db';
import type { FilterState, MP, Transaction } from '@/lib/types';
import cytoscape from 'cytoscape';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import GraphControls from './GraphControls';
import MoneyParticles from './MoneyParticles';

// Node colors for different types with enhanced gradients
const nodeColors = {
  president: 'radial-gradient(circle, #9b4dff 0%, #8a2be2 100%)', // enhanced purple
  mp: 'radial-gradient(circle, #ff65f5 0%, #ff10f0 100%)',       // enhanced pink
  company: 'radial-gradient(circle, #5fff8f 0%, #0fff50 100%)',  // enhanced green
  taxpayer: 'radial-gradient(circle, #00f0ff 0%, #0099ff 100%)', // blue gradient
};

// Edge colors with animation properties
const edgeColors = {
  default: '#00f0ff',
  highlighted: '#ffff00',
  suspicious: '#ff10f0',
};

interface D3TaxFlowGraphProps {
  filters: FilterState;
  onMPSelect: (mp: MP | null) => void;
}

export default function D3TaxFlowGraph({ filters, onMPSelect }: D3TaxFlowGraphProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mps, setMPs] = useState<MP[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<any>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [highlightSuspicious, setHighlightSuspicious] = useState(false);
  const [currentLayout, setCurrentLayout] = useState('breadthfirst');
  const rotationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [activeTransactions, setActiveTransactions] = useState<Array<{
    source: { x: number; y: number };
    target: { x: number; y: number };
    amount: number;
  }>>([]);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showNodeDetails, setShowNodeDetails] = useState(false);
  const [transactionStats, setTransactionStats] = useState({ total: 0, average: 0 });

  // Format currency for display
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  const handleFilterChange = (filters: any) => {
    if (!cyRef.current) return;

    const { dateRange, sector } = filters;
    
    // Reset all elements
    cyRef.current.elements().removeClass('filtered');
    
    // Apply date filter with animation
    if (dateRange.start || dateRange.end) {
      cyRef.current.edges().forEach((edge: any) => {
        const data = edge.data();
        const date = new Date(data.date);
        const start = dateRange.start ? new Date(dateRange.start) : null;
        const end = dateRange.end ? new Date(dateRange.end) : null;
        
        if ((start && date < start) || (end && date > end)) {
          edge.addClass('filtered');
          edge.connectedNodes().addClass('filtered');
        }
      });
    }
    
    // Apply sector filter with animation
    if (sector) {
      cyRef.current.nodes().forEach((node: any) => {
        const data = node.data();
        if (data.sector && data.sector !== sector) {
          node.addClass('filtered');
          node.connectedEdges().addClass('filtered');
        }
      });
    }

    // Animate the layout to adjust
    cyRef.current.layout({
      name: currentLayout,
      animate: true,
      animationDuration: 800,
      padding: 30,
      spacingFactor: 1.5,
      directed: true
    }).run();
  };

  const handleLayoutChange = (layout: string) => {
    if (!cyRef.current) return;
    
    setCurrentLayout(layout);
    cyRef.current.layout({
      name: layout,
      animate: true,
      animationDuration: 1000,
      padding: 30,
      spacingFactor: 1.5,
      directed: true
    }).run();
  };

  const handleAutoRotateChange = (enabled: boolean) => {
    setAutoRotate(enabled);
    
    if (enabled && !rotationIntervalRef.current) {
      rotationIntervalRef.current = setInterval(() => {
        if (cyRef.current) {
          cyRef.current.nodes().forEach((node: any) => {
            const pos = node.position();
            const angle = Math.PI / 360; // Slower rotation
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            node.animate({
              position: {
                x: pos.x * cos - pos.y * sin,
                y: pos.x * sin + pos.y * cos
              }
            }, {
              duration: 50,
              queue: false
            });
          });
        }
      }, 50);
    } else if (!enabled && rotationIntervalRef.current) {
      clearInterval(rotationIntervalRef.current);
      rotationIntervalRef.current = null;
    }
  };

  const handleHighlightSuspiciousChange = (enabled: boolean) => {
    setHighlightSuspicious(enabled);
    
    if (!cyRef.current) return;
    
    if (enabled) {
      cyRef.current.nodes().forEach((node: any) => {
        const data = node.data();
        if (data.suspiciousCount && data.suspiciousCount > 0) {
          node.addClass('suspicious');
          node.connectedEdges().addClass('suspicious');
        }
      });
    } else {
      cyRef.current.elements().removeClass('suspicious');
    }
  };

  const handleNodeTap = (evt: any) => {
    const node = evt.target;
    const data = node.data();
    setSelectedNode(data);
    setShowNodeDetails(true);
    
    // If it's an MP, call the onMPSelect callback
    if (data.type === 'mp') {
      const mp = mps.find(m => `mp-${m.id}` === data.id);
      if (mp) {
        onMPSelect(mp);
      }
    } else {
      onMPSelect(null);
    }
    
    // Highlight connected edges with animation
    cyRef.current.elements().removeClass('highlighted');
    const neighborhood = node.neighborhood();
    neighborhood.addClass('highlighted');
    
    // Calculate transaction statistics for this node
    const connectedEdges = node.connectedEdges();
    let totalAmount = 0;
    let count = 0;
    
    connectedEdges.forEach((edge: any) => {
      const edgeData = edge.data();
      if (edgeData.value) {
        totalAmount += edgeData.value;
        count++;
      }
    });
    
    setTransactionStats({
      total: totalAmount,
      average: count > 0 ? totalAmount / count : 0
    });
    
    // Get connected edges for money flow animation
    const transactions = connectedEdges.map((edge: any) => {
      const edgeData = edge.data();
      const sourceNode = edge.source();
      const targetNode = edge.target();
      return {
        id: edgeData.id,
        sourceX: sourceNode.position().x,
        sourceY: sourceNode.position().y,
        targetX: targetNode.position().x,
        targetY: targetNode.position().y,
        amount: edgeData.value
      };
    });
    setActiveTransactions(transactions);
    
    // Zoom to the selected node with animation
    cyRef.current.animate({
      zoom: 1.5,
      center: {
        eles: node
      }
    }, {
      duration: 800
    });
  };

  const handleZoom = (direction: 'in' | 'out' | 'reset') => {
    if (!cyRef.current) return;
    
    const currentZoom = cyRef.current.zoom();
    let newZoom = currentZoom;
    
    if (direction === 'in') {
      newZoom = currentZoom * 1.2;
    } else if (direction === 'out') {
      newZoom = currentZoom / 1.2;
    } else {
      newZoom = 1;
    }
    
    cyRef.current.animate({
      zoom: newZoom,
      center: direction === 'reset' ? undefined : cyRef.current.center()
    }, {
      duration: 300
    });
    
    setZoomLevel(newZoom);
  };

  useEffect(() => {
    if (!containerRef.current) return;

    cyRef.current = cytoscape({
      container: containerRef.current,
      elements: {
        nodes: [
          // Taxpayer node at the top
          {
            data: { id: 'taxpayer', label: 'Mokesčių mokėtojai', type: 'taxpayer' },
            position: { x: 400, y: 50 }
          },
          // President node in the middle
          {
            data: { id: 'president', label: 'Prezidentas', type: 'president' },
            position: { x: 400, y: 200 }
          },
          // MP nodes in a row below
          ...[1, 2, 3].map((id) => ({
            data: { id: `mp${id}`, label: `Seimo narys ${id}`, type: 'mp' },
            position: { x: 200 + id * 150, y: 350 }
          })),
          // Company nodes at the bottom
          ...[1, 2, 3, 4, 5].map((id) => ({
            data: { id: `company${id}`, label: `Įmonė ${id}`, type: 'company' },
            position: { x: 100 + id * 150, y: 500 }
          }))
        ],
        edges: [
          // Edges from taxpayer to president
          { data: { source: 'taxpayer', target: 'president', id: 'e1' } },
          // Edges from president to MPs
          ...[1, 2, 3].map((id) => ({
            data: { source: 'president', target: `mp${id}`, id: `e2${id}` }
          })),
          // Edges from MPs to companies
          ...[1, 2, 3].flatMap((mpId) => 
            [1, 2, 3, 4, 5].map((companyId) => ({
              data: { source: `mp${mpId}`, target: `company${companyId}`, id: `e3${mpId}${companyId}` }
            }))
          )
        ]
      },
      style: [
        {
          selector: 'node',
          style: {
            'label': 'data(label)',
            'text-valign': 'center',
            'text-halign': 'center',
            'font-size': '12px',
            'color': '#fff',
            'text-outline-width': 2,
            'text-outline-color': '#000',
            'width': 40,
            'height': 40,
            'border-width': 2,
            'border-color': '#fff'
          }
        },
        {
          selector: 'node[type="taxpayer"]',
          style: {
            'background-color': '#00f0ff',
            'shape': 'round-rectangle'
          }
        },
        {
          selector: 'node[type="president"]',
          style: {
            'background-color': '#8a2be2',
            'shape': 'diamond'
          }
        },
        {
          selector: 'node[type="mp"]',
          style: {
            'background-color': '#ff10f0',
            'shape': 'ellipse'
          }
        },
        {
          selector: 'node[type="company"]',
          style: {
            'background-color': '#0fff50',
            'shape': 'round-rectangle'
          }
        },
        {
          selector: 'edge',
          style: {
            'width': 2,
            'line-color': '#fff',
            'target-arrow-color': '#fff',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier'
          }
        }
      ],
      layout: {
        name: 'preset'
      },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false
    });

    const loadData = async () => {
      setLoading(true);
      try {
        await initDB();
        const [mpsData, transactionsData] = await Promise.all([
          getMPs(),
          getTransactions()
        ]);
        
        setMPs(mpsData);
        setTransactions(transactionsData);
        
        // Create president node
        const elements = [{
          data: {
            id: 'president',
            name: 'Gitanas Nausėda',
            type: 'president',
            color: nodeColors.president,
            shadowColor: '#8a2be2',
            size: 80,
            photo: 'https://www.lrp.lt/data/public/uploads/2019/07/gitanas-nauseda-1350x1800.jpg'
          }
        }];

        // Create taxpayer node (new addition)
        elements.push({
          data: {
            id: 'taxpayer',
            name: 'Lietuvos mokesčių mokėtojai',
            type: 'taxpayer',
            color: nodeColors.taxpayer,
            shadowColor: '#00f0ff',
            size: 70
          }
        });
        
        // Connect taxpayer to president
        elements.push({
          data: {
            id: 'tax-pres',
            source: 'taxpayer',
            target: 'president',
            value: 10000 // Large connection weight
          }
        });

        // Create MP nodes and connect to president
        mpsData.forEach(mp => {
          elements.push({
            data: {
              id: `mp-${mp.id}`,
              name: mp.name,
              type: 'mp',
              color: nodeColors.mp,
              shadowColor: '#ff10f0',
              size: 60,
              photo: mp.photo_url || '/mp-placeholder.png',
              committee: mp.committee
            }
          });
          
          // Connect MP to president
          elements.push({
            data: {
              id: `pres-mp-${mp.id}`,
              source: 'president',
              target: `mp-${mp.id}`,
              value: 5000 // Base connection weight
            }
          });
        });

        // Create company nodes and transactions
        const companies = new Set();
        const suspiciousTransactions = new Map();
        
        transactionsData.forEach(tx => {
          const companyId = `company-${tx.company.replace(/\s+/g, '-')}`;
          
          if (!companies.has(companyId)) {
            companies.add(companyId);
            elements.push({
              data: {
                id: companyId,
                name: tx.company,
                type: 'company',
                color: nodeColors.company,
                shadowColor: '#0fff50',
                size: 40,
                sector: tx.sector
              }
            });
          }

          // Connect MP to company
          elements.push({
            data: {
              id: `tx-${tx.id}`,
              source: `mp-${tx.mp_id}`,
              target: companyId,
              value: tx.amount,
              date: tx.date,
              description: tx.description,
              goal: tx.goal,
              timeline: tx.timeline,
              sector: tx.sector,
              subcategory: tx.subcategory
            }
          });
          
          // Track potentially suspicious transactions (high value)
          if (tx.amount > 8000) {
            const mpId = `mp-${tx.mp_id}`;
            suspiciousTransactions.set(mpId, (suspiciousTransactions.get(mpId) || 0) + 1);
            suspiciousTransactions.set(companyId, (suspiciousTransactions.get(companyId) || 0) + 1);
          }
        });
        
        // Add suspicious count to nodes
        elements.forEach(ele => {
          if (ele.data && suspiciousTransactions.has(ele.data.id)) {
            ele.data.suspiciousCount = suspiciousTransactions.get(ele.data.id);
          }
        });

        cyRef.current.add(elements);
        cyRef.current.layout({
          name: 'breadthfirst',
          directed: true,
          padding: 30,
          spacingFactor: 1.5,
          animate: true,
          animationDuration: 1000
        }).run();

        // Add interactivity
        cyRef.current.on('tap', 'node', handleNodeTap);
        
        // Add tap on background to deselect
        cyRef.current.on('tap', function(event: any) {
          if (event.target === cyRef.current) {
            setSelectedNode(null);
            setShowNodeDetails(false);
            cyRef.current.elements().removeClass('highlighted');
            setActiveTransactions([]);
            onMPSelect(null);
          }
        });

        // Add hover effects
        cyRef.current.on('mouseover', 'node', (evt: any) => {
          const node = evt.target;
          node.animate({
            style: {
              'border-width': '5px',
              'border-color': '#00f0ff',
              'border-opacity': 1,
              'shadow-blur': '20px',
              'shadow-opacity': 0.8,
              'overlay-opacity': 0.2
            }
          }, {
            duration: 300
          });
        });

        cyRef.current.on('mouseout', 'node', (evt: any) => {
          const node = evt.target;
          if (!node.selected()) {
            node.animate({
              style: {
                'border-width': '3px',
                'border-color': '#ffffff',
                'border-opacity': 0.7,
                'shadow-blur': '10px',
                'shadow-opacity': 0.5,
                'overlay-opacity': 0
              }
            }, {
              duration: 300
            });
          }
        });

        // Add money flow animations
        setInterval(() => {
          cyRef.current.edges().forEach((edge: any) => {
            edge.animate({
              style: {
                'line-dash-offset': -50
              },
              duration: 2000,
              queue: false,
              complete: () => {
                edge.style({
                  'line-dash-offset': 0
                });
              }
            });
          });
        }, 3000);

      } catch (error) {
        console.error('Failed to load data:', error);
        setError('Failed to load data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
    
    return () => {
      if (cyRef.current) {
        cyRef.current.destroy();
      }
    };
  }, [onMPSelect]);

  // Cleanup rotation interval
  useEffect(() => {
    return () => {
      if (rotationIntervalRef.current) {
        clearInterval(rotationIntervalRef.current);
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <motion.div
          className="w-20 h-20 border-4 border-t-neon-blue border-r-neon-purple border-b-neon-pink border-l-neon-green rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
        />
        <motion.p 
          className="mt-4 text-white text-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Kraunami duomenys...
        </motion.p>
      </div>
    );
  }

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center h-full"
      >
        <div className="bg-red-500/20 backdrop-blur-md rounded-xl border border-red-500/40 p-6 max-w-md">
          <h3 className="text-xl font-bold text-red-400 mb-2">Klaida</h3>
          <p className="text-white">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-500/30 hover:bg-red-500/50 rounded-lg text-white transition-colors"
          >
            Bandyti dar kartą
          </button>
      </div>
      </motion.div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-grid-lines bg-grid-pattern opacity-20 pointer-events-none" />
      
      {/* Main graph container */}
      <div ref={containerRef} className="w-full h-full" />
      
      {/* Money flow particles */}
      {activeTransactions.map((transaction, index) => (
        <MoneyParticles
          key={index}
          sourceX={transaction.source.x}
          sourceY={transaction.source.y}
          targetX={transaction.target.x}
          targetY={transaction.target.y}
          amount={transaction.amount}
        />
      ))}
      
      {/* Zoom controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="absolute bottom-6 left-6 bg-glass-dark/80 backdrop-blur-md p-3 rounded-xl border border-glass-light/20 flex space-x-2 hover:shadow-neon-blue transition-all duration-300"
      >
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleZoom('in')}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-glass-dark hover:bg-neon-blue/20 text-white transition-colors"
        >
          <span className="text-xl">+</span>
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleZoom('reset')}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-glass-dark hover:bg-neon-blue/20 text-white transition-colors"
        >
          <span className="text-sm">100%</span>
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleZoom('out')}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-glass-dark hover:bg-neon-blue/20 text-white transition-colors"
        >
          <span className="text-xl">-</span>
        </motion.button>
      </motion.div>
      
      {/* Graph controls */}
      <GraphControls
        onFilterChange={handleFilterChange}
        onLayoutChange={handleLayoutChange}
        onAutoRotateChange={handleAutoRotateChange}
        onHighlightSuspiciousChange={handleHighlightSuspiciousChange}
      />
      
      {/* Selected node details panel */}
      {selectedNode && showNodeDetails && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          className="absolute top-6 left-6 bg-glass-dark/90 backdrop-blur-md p-6 rounded-xl border border-glass-light/20 max-w-sm hover:shadow-neon-blue transition-all duration-300"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center">
              {selectedNode.photo && (
                <div className="w-12 h-12 rounded-full overflow-hidden mr-3 border-2 border-white/30">
                  <img src={selectedNode.photo} alt={selectedNode.name} className="w-full h-full object-cover" />
                </div>
              )}
              <div>
                <h3 className="text-xl font-bold mb-1 text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple">
                  {selectedNode.name}
                </h3>
                <div className="flex items-center">
                  <span className={`inline-block w-3 h-3 rounded-full mr-2 ${
                    selectedNode.type === 'president' ? 'bg-purple-500' : 
                    selectedNode.type === 'mp' ? 'bg-pink-500' : 
                    selectedNode.type === 'taxpayer' ? 'bg-blue-500' : 'bg-green-500'
                  }`}></span>
                  <p className="text-sm text-gray-300 capitalize">{selectedNode.type}</p>
                </div>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                setShowNodeDetails(false);
                setTimeout(() => setSelectedNode(null), 300);
              }}
              className="text-gray-400 hover:text-white transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10"
            >
              ✕
            </motion.button>
          </div>
          
          <div className="space-y-4">
            {selectedNode.committee && (
              <div>
                <h4 className="text-xs uppercase tracking-wider text-gray-400 mb-1">Komitetas</h4>
                <p className="text-sm text-white">{selectedNode.committee}</p>
              </div>
            )}
            
            {transactionStats.total > 0 && (
              <div>
                <h4 className="text-xs uppercase tracking-wider text-gray-400 mb-1">Finansinė informacija</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400">Bendra suma</p>
                    <p className="text-lg font-bold text-neon-blue">{formatCurrency(transactionStats.total)}</p>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400">Vidutinė suma</p>
                    <p className="text-lg font-bold text-neon-green">{formatCurrency(transactionStats.average)}</p>
                  </div>
                </div>
              </div>
            )}
            
            {selectedNode.suspiciousCount > 0 && (
              <div className="bg-neon-pink/10 border border-neon-pink/30 rounded-lg p-3">
                <h4 className="text-xs uppercase tracking-wider text-neon-pink mb-1">Įtartini sandoriai</h4>
                <p className="text-2xl font-bold text-neon-pink">{selectedNode.suspiciousCount}</p>
                <p className="text-xs text-gray-300 mt-1">Aptikti neįprasti ar didelės vertės sandoriai</p>
              </div>
            )}
            
            {selectedNode.type === 'mp' && (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  const mp = mps.find(m => `mp-${m.id}` === selectedNode.id);
                  if (mp) onMPSelect(mp);
                }}
                className="w-full py-2 px-4 bg-neon-blue/20 hover:bg-neon-blue/30 rounded-lg text-white text-sm transition-colors mt-2"
              >
                Peržiūrėti visus sandorius
              </motion.button>
            )}
      </div>
        </motion.div>
      )}
    </div>
  );
} 