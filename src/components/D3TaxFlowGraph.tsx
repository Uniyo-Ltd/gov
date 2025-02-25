'use client';

import { getMPs, getTransactions, initDB } from '@/lib/db';
import type { MP, Transaction } from '@/lib/types';
import * as d3 from 'd3';
import { useCallback, useEffect, useRef, useState } from 'react';

// Format currency helper
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('lt-LT', { 
    style: 'currency', 
    currency: 'EUR',
    maximumFractionDigits: 0
  }).format(amount);
};

// Node types for the graph
type NodeType = 'taxpayer' | 'mp' | 'company' | 'president';

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: NodeType;
  radius: number;
  amount?: number;
  photo_url?: string;
  committee?: string;
  color?: string;
  suspiciousCount?: number;
  x?: number;
  y?: number;
  z?: number; // Added for 3D effect
  depth?: number; // Layer depth for 3D tree
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  value: number;
  suspicious?: boolean;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export default function D3TaxFlowGraph() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mps, setMPs] = useState<MP[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [showSuspicious, setShowSuspicious] = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);
  const animationRef = useRef<number | null>(null);

  // Enhanced color palette with gradients for 3D effect
  const nodeColors = {
    taxpayer: { fill: '#00f0ff', stroke: '#00c0cc' }, // neon-blue
    president: { fill: '#8a2be2', stroke: '#6a22b2' }, // neon-purple
    mp: { fill: '#ff10f0', stroke: '#cc0dcc' },       // neon-pink
    company: { fill: '#0fff50', stroke: '#0ccc40' }   // neon-green
  };

  // Load data from database
  useEffect(() => {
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
      } catch (error) {
        console.error('Failed to load data:', error);
        setError('Failed to load data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Auto-rotation animation
  useEffect(() => {
    const animate = () => {
      if (autoRotate) {
        setRotationAngle(prev => (prev + 0.2) % 360);
      }
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animationRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [autoRotate]);

  // Process data for visualization
  useEffect(() => {
    if (!mps.length || !transactions.length) return;

    // Process transactions to find suspicious patterns
    const mpTotals = new Map<string, number>();
    const mpCompanyTransactions = new Map<string, Map<string, number>>();
    const suspiciousPatterns = new Set<string>();
    
    transactions.forEach(t => {
      if (!t.mp_name || !t.company) return;
      
      const mpTotal = mpTotals.get(t.mp_name) || 0;
      mpTotals.set(t.mp_name, mpTotal + t.amount);
      
      const mpCompanies = mpCompanyTransactions.get(t.mp_name) || new Map<string, number>();
      const companyTotal = mpCompanies.get(t.company) || 0;
      mpCompanies.set(t.company, companyTotal + t.amount);
      mpCompanyTransactions.set(t.mp_name, mpCompanies);
      
      // Enhanced suspicious pattern detection
      if (t.amount > 50000) {
        suspiciousPatterns.add(`${t.mp_name}-large-${t.company}`);
      }
      
      if ((mpCompanies.get(t.company) || 0) > 5) {
        suspiciousPatterns.add(`${t.mp_name}-frequent-${t.company}`);
      }
      
      // Detect patterns of MPs with connections to the same companies
      const mpDate = new Date(t.date);
      transactions.forEach(t2 => {
        if (t2.mp_name && t2.mp_name !== t.mp_name && t2.company === t.company) {
          const t2Date = new Date(t2.date);
          // If transactions to same company are within 7 days
          if (Math.abs(mpDate.getTime() - t2Date.getTime()) < 7 * 24 * 60 * 60 * 1000) {
            suspiciousPatterns.add(`${t.mp_name}-connection-${t2.mp_name}-${t.company}`);
          }
        }
      });
    });

    // Create graph nodes with 3D depth
    const nodes: GraphNode[] = [];
    const links: GraphLink[] = [];
    const companies = new Set<string>();
    
    // Add taxpayer node (depth 0)
    nodes.push({
      id: 'taxpayer',
      name: 'Lithuanian Taxpayers',
      type: 'taxpayer',
      radius: 35,
      color: nodeColors.taxpayer.fill,
      depth: 0
    });
    
    // Add president node (depth 0)
    nodes.push({
      id: 'president',
      name: 'Gitanas Nausėda',
      type: 'president',
      radius: 40,
      color: nodeColors.president.fill,
      depth: 0
    });
    
    // Add link from taxpayers to president
    links.push({
      source: 'taxpayer',
      target: 'president',
      value: 100
    });
    
    // Add MP nodes (depth 1)
    mps.forEach(mp => {
      const totalAmount = mpTotals.get(mp.name) || 0;
      if (totalAmount > 0) {
        const suspiciousCount = Array.from(suspiciousPatterns)
          .filter(pattern => mp.name && pattern.startsWith(mp.name)).length;
        
        nodes.push({
          id: `mp-${mp.id}`,
          name: mp.name,
          type: 'mp',
          radius: 15 + (totalAmount / 10000), // Size based on total amount
          amount: totalAmount,
          photo_url: mp.photo_url,
          committee: mp.committee,
          color: suspiciousCount > 0 ? '#ff10f0' : '#8a2be2', // Suspicious MPs are pink
          suspiciousCount,
          depth: 1
        });
        
        // Add link from president to MP
        links.push({
          source: 'president',
          target: `mp-${mp.id}`,
          value: totalAmount / 10000
        });
        
        // Process companies for this MP
        const mpCompanies = mpCompanyTransactions.get(mp.name) || new Map();
        mpCompanies.forEach((amount, company) => {
          companies.add(company);
          
          // Check if this transaction is suspicious
          const isSuspicious = suspiciousPatterns.has(`${mp.name}-frequent-${company}`) || 
                              suspiciousPatterns.has(`${mp.name}-large-${company}`);
          
          // Add link from MP to company
          links.push({
            source: `mp-${mp.id}`,
            target: `company-${company}`,
            value: amount / 5000,
            suspicious: isSuspicious
          });
        });
      }
    });
    
    // Add company nodes (depth 2)
    companies.forEach(company => {
      nodes.push({
        id: `company-${company}`,
        name: company,
        type: 'company',
        radius: 12,
        color: nodeColors.company.fill,
        depth: 2
      });
    });
    
    setGraphData({ nodes, links });
  }, [mps, transactions]);

  // Initialize and update D3 visualization
  useEffect(() => {
    if (!svgRef.current || !graphData.nodes.length) return;

    // Clear previous visualization
    d3.select(svgRef.current).selectAll("*").remove();

    const svg = d3.select(svgRef.current);
    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;
    
    // Create a force simulation with 3D-like positioning
    const simulation = d3.forceSimulation<GraphNode>(graphData.nodes as GraphNode[])
      .force("link", d3.forceLink<GraphNode, GraphLink>(graphData.links)
        .id(d => d.id)
        .distance(d => 100 + d.value * 2)
        .strength(0.1))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide<GraphNode>().radius(d => (d.radius || 10) * 1.2))
      .force("y", d3.forceY().strength(d => {
        // Position nodes by depth for tree-like structure
        const depthStrength = 0.1;
        const depth = (d as GraphNode).depth || 0;
        return depthStrength * (depth - 1.5); // Center around depth 1.5
      }));

    // Create a container for the 3D scene with perspective transform
    const container = svg.append("g")
      .attr("class", "scene")
      .attr("transform", `translate(${width/2},${height/2}) rotate(${rotationAngle}) translate(${-width/2},${-height/2})`);
    
    // Create links with gradient and animation
    const link = container.append("g")
      .attr("class", "links")
      .selectAll("path")
      .data(graphData.links)
      .enter()
      .append("path")
      .attr("stroke", d => (d.suspicious && showSuspicious) ? '#ff10f0' : '#ffffff')
      .attr("stroke-opacity", 0.3)
      .attr("stroke-width", d => Math.sqrt(d.value) / 2)
      .attr("fill", "none")
      .attr("class", "link-path");
    
    // Add flow animation to links
    container.selectAll(".link-path")
      .append("animate")
      .attr("attributeName", "stroke-dashoffset")
      .attr("values", "0;-20")
      .attr("dur", "1s")
      .attr("repeatCount", "indefinite");

    // Create nodes with 3D effect
    const node = container.append("g")
      .attr("class", "nodes")
      .selectAll("g")
      .data(graphData.nodes)
      .enter()
      .append("g")
      .call(d3.drag<SVGGElement, GraphNode>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended));

    // Add 3D-like circles to nodes with shadow and gradient
    node.append("circle")
      .attr("r", d => d.radius)
      .attr("fill", d => {
        const color = d.color || nodeColors[d.type].fill;
        const id = `gradient-${d.id}`;
        
        // Create radial gradient for 3D effect
        const gradient = svg.append("defs")
          .append("radialGradient")
          .attr("id", id)
          .attr("cx", "30%")
          .attr("cy", "30%")
          .attr("r", "70%");
          
        gradient.append("stop")
          .attr("offset", "0%")
          .attr("stop-color", d3.rgb(color).brighter(1).toString());
          
        gradient.append("stop")
          .attr("offset", "100%")
          .attr("stop-color", d3.rgb(color).darker(0.5).toString());
          
        return `url(#${id})`;
      })
      .attr("stroke", d => d.color ? d3.rgb(d.color).darker(0.5).toString() : nodeColors[d.type].stroke)
      .attr("stroke-width", 1.5)
      .attr("fill-opacity", 0.9)
      // Add drop shadow filter
      .style("filter", "drop-shadow(0px 3px 3px rgba(0,0,0,0.3))");

    // Add MP photos if available with circular clip path
    node.filter(d => d.type === 'mp' && Boolean(d.photo_url))
      .append("clipPath")
      .attr("id", d => `clip-${d.id}`)
      .append("circle")
      .attr("r", d => d.radius * 0.8);

    node.filter(d => d.type === 'mp' && Boolean(d.photo_url))
      .append("image")
      .attr("xlink:href", d => d.photo_url || '')
      .attr("x", d => -d.radius * 0.8)
      .attr("y", d => -d.radius * 0.8)
      .attr("width", d => d.radius * 1.6)
      .attr("height", d => d.radius * 1.6)
      .attr("clip-path", d => `url(#clip-${d.id})`)
      .style("filter", "drop-shadow(0px 2px 2px rgba(0,0,0,0.3))");

    // Add glow effect to suspicious nodes
    node.filter(d => d.type === 'mp' && Boolean(d.suspiciousCount && d.suspiciousCount > 0))
      .append("circle")
      .attr("r", d => d.radius * 1.2)
      .attr("fill", "none")
      .attr("stroke", "#ff10f0")
      .attr("stroke-width", 2)
      .attr("stroke-opacity", 0.5)
      .attr("class", "pulse-circle");
      
    // Add pulse animation to suspicious nodes
    svg.append("style").text(`
      @keyframes pulse {
        0% { stroke-opacity: 0.5; stroke-width: 2; }
        50% { stroke-opacity: 0.8; stroke-width: 3; }
        100% { stroke-opacity: 0.5; stroke-width: 2; }
      }
      .pulse-circle {
        animation: pulse 2s infinite ease-in-out;
      }
    `);

    // Add labels to nodes with 3D-like shadow
    node.append("text")
      .text(d => d.name)
      .attr("dy", d => d.radius + 15)
      .attr("text-anchor", "middle")
      .attr("fill", "#ffffff")
      .attr("font-size", "10px")
      .attr("font-family", "sans-serif")
      .attr("pointer-events", "none")
      .style("text-shadow", "0px 2px 3px rgba(0,0,0,0.5)");

    // Add click event to nodes
    node.on("click", (event, d) => {
      setSelectedNode(selectedNode?.id === d.id ? null : d);
    });

    // Update positions on simulation tick with 3D perspective
    simulation.on("tick", () => {
      // Calculate curved paths for links to create 3D effect
      link.attr("d", (d) => {
        const sourceNode = d.source as GraphNode;
        const targetNode = d.target as GraphNode;
        const sourceX = sourceNode.x || 0;
        const sourceY = sourceNode.y || 0;
        const targetX = targetNode.x || 0;
        const targetY = targetNode.y || 0;
        
        // Calculate control point for curved path
        const dx = targetX - sourceX;
        const dy = targetY - sourceY;
        const dr = Math.sqrt(dx * dx + dy * dy);
        
        // Create curved path with different curvature based on depth
        const sourceDepth = sourceNode.depth || 0;
        const targetDepth = targetNode.depth || 0;
        const depthDiff = Math.abs(targetDepth - sourceDepth);
        
        if (depthDiff <= 1) {
          // Direct connection for adjacent layers
          return `M${sourceX},${sourceY}L${targetX},${targetY}`;
        } else {
          // Curved connection for non-adjacent layers
          return `M${sourceX},${sourceY}A${dr * 1.5},${dr * 1.5} 0 0,1 ${targetX},${targetY}`;
        }
      });

      // Position nodes with 3D perspective effect
      node.attr("transform", d => {
        const depth = d.depth || 0;
        const scale = 1 - (depth * 0.05); // Scale down nodes that are "further away"
        return `translate(${d.x || 0},${d.y || 0}) scale(${scale})`;
      });
    });

    // Drag functions
    function dragstarted(event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    // Store simulation reference for cleanup
    simulationRef.current = simulation;

    // Cleanup function
    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop();
      }
    };
  }, [graphData, showSuspicious, rotationAngle]);

  // Render selected node details
  const renderNodeDetails = useCallback(() => {
    if (!selectedNode) return null;
    
    return (
      <div className="absolute bottom-4 left-4 right-4 bg-glass-dark/80 backdrop-blur-md rounded-lg p-4 border border-glass-light/20 text-white">
        <div className="flex items-start gap-4">
          {selectedNode.type === 'mp' && selectedNode.photo_url && (
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-neon-blue shadow-neon-blue">
              <img 
                src={selectedNode.photo_url} 
                alt={selectedNode.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
            </div>
          )}
          
          <div className="flex-1">
            <h3 className="text-lg font-medium text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple">
              {selectedNode.name}
            </h3>
            
            <div className="text-sm text-white/70 mt-1">
              {selectedNode.type === 'mp' && (
                <>
                  <div>{selectedNode.committee}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-neon-green font-medium">
                      {formatCurrency(selectedNode.amount || 0)}
                    </span>
                    <span>total spending</span>
                  </div>
                  {selectedNode.suspiciousCount && selectedNode.suspiciousCount > 0 && (
                    <div className="mt-1 text-neon-pink">
                      {selectedNode.suspiciousCount} suspicious transaction patterns detected
                    </div>
                  )}
                </>
              )}
              
              {selectedNode.type === 'company' && (
                <div className="mt-1">
                  Recipient of government funds
                </div>
              )}
              
              {selectedNode.type === 'taxpayer' && (
                <div className="mt-1">
                  Source of government funding
                </div>
              )}
              
              {selectedNode.type === 'president' && (
                <div className="mt-1">
                  Distributes funds to Seimas members
                </div>
              )}
            </div>
          </div>
          
          <button 
            onClick={() => setSelectedNode(null)}
            className="text-white/60 hover:text-white"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    );
  }, [selectedNode]);

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64">
        <div className="w-12 h-12 border-4 border-t-neon-blue border-r-neon-purple border-b-neon-pink border-l-neon-green rounded-full animate-spin"></div>
        <div className="mt-3 text-sm text-white/70">Loading visualization...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-neon-pink text-center p-4">
        <div className="text-xl mb-2">Error</div>
        <div className="text-sm">{error}</div>
      </div>
    );
  }

  return (
    <div className="relative h-full" ref={containerRef}>
      <div className="absolute top-0 left-0 right-0 z-10 p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-neon-blue via-neon-purple to-neon-pink">
          Lithuanian Tax Flow Visualization
        </h1>
        
        <div className="flex gap-2">
          <button
            onClick={() => setShowSuspicious(!showSuspicious)}
            className={`px-3 py-1.5 text-xs rounded-full transition-all duration-300 flex items-center gap-1.5
                     ${showSuspicious 
                       ? 'bg-neon-pink/20 text-neon-pink ring-1 ring-neon-pink/50' 
                       : 'bg-glass-light/10 text-white/70 hover:bg-glass-light/20'}`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            Highlight Suspicious
          </button>
          
          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={`px-3 py-1.5 text-xs rounded-full transition-all duration-300 flex items-center gap-1.5
                     ${autoRotate 
                       ? 'bg-neon-blue/20 text-neon-blue ring-1 ring-neon-blue/50' 
                       : 'bg-glass-light/10 text-white/70 hover:bg-glass-light/20'}`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" />
            </svg>
            {autoRotate ? 'Stop Rotation' : 'Start Rotation'}
          </button>
        </div>
      </div>
      
      <svg ref={svgRef} width="100%" height="100%" />
      
      {renderNodeDetails()}
      
      <div className="absolute bottom-4 right-4 text-xs text-white/50">
        Click on nodes to explore connections • Drag to reposition
      </div>
    </div>
  );
} 