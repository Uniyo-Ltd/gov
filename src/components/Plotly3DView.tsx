'use client';

import { getMPs, getTransactions } from '@/lib/db';
import type { FilterState, MP, Transaction } from '@/lib/types';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import LoadingSpinner from './LoadingSpinner';

// Import Plotly dynamically to avoid SSR issues
const Plot = dynamic(() => import('react-plotly.js'), {
  ssr: false,
  loading: () => <LoadingSpinner />
});

interface Plotly3DViewProps {
  filters: FilterState;
}

interface Node3D {
  x: number[];
  y: number[];
  z: number[];
  text: string[];
  mode: string;
  type: string;
  marker: {
    color: string | string[];
    size: number | number[];
    opacity?: number;
    symbol?: string;
    line?: {
      color: string;
      width: number;
    };
  };
  name: string;
  hoverinfo: string;
  hovertemplate?: string;
  showlegend: boolean;
  textposition?: string;
}

interface Edge3D {
  x: number[];
  y: number[];
  z: number[];
  mode: string;
  type: string;
  line: {
    color: string;
    width: number;
  };
  hoverinfo: string;
  showlegend: boolean;
}

export default function Plotly3DView({ filters }: Plotly3DViewProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [mps, setMPs] = useState<MP[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [plotData, setPlotData] = useState<any[]>([]);
  const [layout, setLayout] = useState<any>({});
  const cameraPosition = useRef({ 
    eye: { x: 1.5, y: 1.5, z: 1.5 } 
  });
  const [rotationAngle, setRotationAngle] = useState(0);
  const animationRef = useRef<number | null>(null);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [transactionsData, mpsData] = await Promise.all([
          getTransactions(),
          getMPs()
        ]);
        setTransactions(transactionsData);
        setMPs(mpsData);
      } catch (error) {
        console.error('Failed to load data:', error);
        setError('Failed to load data for 3D visualization');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Rotate the camera
  useEffect(() => {
    const animate = () => {
      setRotationAngle(prev => {
        const newAngle = prev + 0.5;
        
        // Update camera position based on angle
        const radians = (newAngle * Math.PI) / 180;
        cameraPosition.current = {
          eye: {
            x: 2 * Math.sin(radians),
            y: 2 * Math.cos(radians),
            z: 1.5 + 0.5 * Math.sin(radians / 2)
          }
        };
        
        // When we have plot data, update the layout
        if (plotData.length > 0) {
          setLayout(prevLayout => ({
            ...prevLayout,
            scene: {
              ...prevLayout.scene,
              camera: cameraPosition.current
            }
          }));
        }
        
        return newAngle % 360;
      });
      
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animationRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [plotData.length]);

  // Process data for 3D visualization when transactions, mps, or filters change
  useEffect(() => {
    if (!transactions.length || !mps.length) return;

    // Apply filters
    let filteredTransactions = [...transactions];
    
    if (filters.mp) {
      filteredTransactions = filteredTransactions.filter(t => 
        t.mpId === filters.mp || t.mp_name === mps.find(mp => mp.id === filters.mp)?.name
      );
    }
    
    if (filters.sector) {
      filteredTransactions = filteredTransactions.filter(t => t.sectorId === filters.sector);
    }
    
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) >= startDate);
    }
    
    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) <= endDate);
    }

    // Create a hierarchical data structure
    const uniqueMPs = new Set<string>();
    const uniqueCompanies = new Set<string>();
    filteredTransactions.forEach(t => {
      if (t.mp_name) uniqueMPs.add(t.mp_name);
      if (t.company) uniqueCompanies.add(t.company);
    });

    // Create node positions for the 3D network
    // President at the top (level 0)
    const presidentPos = { x: 0, y: 0, z: 3 };
    
    // MPs in a circular arrangement (level 1)
    const mpPositions: { [key: string]: { x: number, y: number, z: number } } = {};
    const mpRadius = 1.5;
    const mpLevel = 2;
    Array.from(uniqueMPs).forEach((mp, i) => {
      const angle = (i * 2 * Math.PI) / uniqueMPs.size;
      mpPositions[mp] = {
        x: mpRadius * Math.cos(angle),
        y: mpRadius * Math.sin(angle),
        z: mpLevel
      };
    });
    
    // Companies in a larger circular arrangement (level 2)
    const companyPositions: { [key: string]: { x: number, y: number, z: number } } = {};
    const companyRadius = 2.5;
    const companyLevel = 1;
    Array.from(uniqueCompanies).forEach((company, i) => {
      const angle = (i * 2 * Math.PI) / uniqueCompanies.size;
      companyPositions[company] = {
        x: companyRadius * Math.cos(angle),
        y: companyRadius * Math.sin(angle),
        z: companyLevel
      };
    });

    // Create nodes for 3D plot
    const nodes: Node3D[] = [
      // President node
      {
        x: [presidentPos.x],
        y: [presidentPos.y],
        z: [presidentPos.z],
        text: ['Prezidentas Gitanas Nausėda'],
        mode: 'markers+text',
        type: 'scatter3d',
        marker: {
          color: 'rgba(138, 43, 226, 1)',  // neon-purple
          size: 15,
          line: {
            color: 'rgba(255, 255, 255, 0.8)',
            width: 1
          }
        },
        name: 'Prezidentas',
        hoverinfo: 'text',
        hovertemplate: '<b>Prezidentas</b><br>Gitanas Nausėda<extra></extra>',
        showlegend: true,
        textposition: 'top center'
      },
      
      // MP nodes
      {
        x: Object.values(mpPositions).map(pos => pos.x),
        y: Object.values(mpPositions).map(pos => pos.y),
        z: Object.values(mpPositions).map(pos => pos.z),
        text: Array.from(uniqueMPs),
        mode: 'markers+text',
        type: 'scatter3d',
        marker: {
          color: 'rgba(255, 16, 240, 0.9)',  // neon-pink
          size: 8,
          line: {
            color: 'rgba(255, 255, 255, 0.8)',
            width: 1
          }
        },
        name: 'Parlamentarai',
        hoverinfo: 'text',
        hovertemplate: '<b>Parlamentaras</b><br>%{text}<extra></extra>',
        showlegend: true,
        textposition: 'bottom center'
      },
      
      // Company nodes
      {
        x: Object.values(companyPositions).map(pos => pos.x),
        y: Object.values(companyPositions).map(pos => pos.y),
        z: Object.values(companyPositions).map(pos => pos.z),
        text: Array.from(uniqueCompanies),
        mode: 'markers+text',
        type: 'scatter3d',
        marker: {
          color: 'rgba(15, 255, 80, 0.9)',  // neon-green
          size: 6,
          symbol: 'square',
          line: {
            color: 'rgba(255, 255, 255, 0.8)',
            width: 1
          }
        },
        name: 'Kompanijos',
        hoverinfo: 'text',
        hovertemplate: '<b>Kompanija</b><br>%{text}<extra></extra>',
        showlegend: true,
        textposition: 'bottom center'
      }
    ];

    // Create edges (connections) for 3D plot
    const edges: Edge3D[] = [
      // Connections from President to MPs
      {
        x: [
          ...Array.from(uniqueMPs).map(() => presidentPos.x),
          ...Array.from(uniqueMPs).map(mp => mpPositions[mp].x)
        ],
        y: [
          ...Array.from(uniqueMPs).map(() => presidentPos.y),
          ...Array.from(uniqueMPs).map(mp => mpPositions[mp].y)
        ],
        z: [
          ...Array.from(uniqueMPs).map(() => presidentPos.z),
          ...Array.from(uniqueMPs).map(mp => mpPositions[mp].z)
        ],
        mode: 'lines',
        type: 'scatter3d',
        line: {
          color: 'rgba(138, 43, 226, 0.4)',
          width: 3
        },
        hoverinfo: 'none',
        showlegend: false
      }
    ];

    // Connections from MPs to Companies based on transactions
    const mpToCompanyEdges = filteredTransactions
      .filter(t => t.mp_name && t.company)
      .map(t => {
        const mpName = t.mp_name!;
        const companyName = t.company!;
        const amount = t.amount;
        
        // Scale the line width based on the transaction amount (between 1-10)
        const maxAmount = Math.max(...filteredTransactions.map(t => t.amount));
        const lineWidth = 1 + (amount / maxAmount) * 9;
        
        // Create an edge for this transaction
        return {
          x: [mpPositions[mpName].x, companyPositions[companyName].x],
          y: [mpPositions[mpName].y, companyPositions[companyName].y],
          z: [mpPositions[mpName].z, companyPositions[companyName].z],
          mode: 'lines',
          type: 'scatter3d',
          line: {
            color: 'rgba(255, 16, 240, 0.3)',
            width: lineWidth
          },
          hoverinfo: 'text',
          hovertemplate: `<b>${mpName} → ${companyName}</b><br>€${amount.toLocaleString('lt-LT')}<extra></extra>`,
          showlegend: false
        } as Edge3D;
      });

    // Add all the edges to the plot data
    const allEdges = [...edges, ...mpToCompanyEdges];

    // Set plot data and layout
    setPlotData([...nodes, ...allEdges]);
    
    setLayout({
      title: {
        text: 'Mokesčių srautai 3D vizualizacija',
        font: {
          color: 'white'
        }
      },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      autosize: true,
      margin: {
        l: 0,
        r: 0,
        b: 0,
        t: 50,
        pad: 0
      },
      showlegend: true,
      legend: {
        x: 0,
        y: 1,
        font: {
          color: 'white'
        },
        bgcolor: 'rgba(0,0,0,0.3)'
      },
      scene: {
        xaxis: {
          showgrid: false,
          zeroline: false,
          visible: false
        },
        yaxis: {
          showgrid: false,
          zeroline: false,
          visible: false
        },
        zaxis: {
          showgrid: false,
          zeroline: false,
          visible: false
        },
        camera: cameraPosition.current,
        aspectratio: { x: 1, y: 1, z: 1 }
      }
    });
  }, [transactions, mps, filters]);

  if (loading) {
    return <div className="flex items-center justify-center h-full">
      <LoadingSpinner />
    </div>;
  }

  if (error) {
    return <div className="text-center p-4 text-red-400">{error}</div>;
  }

  return (
    <motion.div 
      className="w-full h-full"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      <div className="absolute top-4 left-4 z-10 bg-glass-dark/70 backdrop-blur-sm p-2 rounded-lg text-sm">
        <p><span className="text-neon-purple">●</span> Prezidentas</p>
        <p><span className="text-neon-pink">●</span> Parlamentarai</p>
        <p><span className="text-neon-green">■</span> Kompanijos</p>
      </div>
      
      <Plot
        data={plotData}
        layout={layout}
        style={{ width: '100%', height: '100%' }}
        config={{ responsive: true }}
      />
    </motion.div>
  );
} 