'use client';

import { getMPs, getTransactions } from '@/lib/db';
import { FilterState, MP, Transaction } from '@/lib/types';
import * as d3 from 'd3';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';

type Node = {
  id: string;
  name: string;
  type: 'president' | 'mp' | 'company' | 'taxpayer';
  amount?: number;
  photoUrl?: string;
  committee?: string;
  parent?: string;
  suspicious?: boolean;
  suspiciousReason?: string;
  children?: Node[];
  transactions?: Transaction[];
};

type RadialTreeVisualizationProps = {
  mps: MP[];
  sectors: Sector[];
  filters: FilterState;
  onMPSelect: (mpId: number) => void;
};

const RadialTreeVisualization = ({ filters, onMPSelect, currentMP }: RadialTreeVisualizationProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Node | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 800 });
  const [loading, setLoading] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<Node | null>(null);
  const { ref, inView } = useInView({
    threshold: 0.1,
    triggerOnce: false,
  });
  const [selectedNodes, setSelectedNodes] = useState<Set<string>>(new Set());
  const [euroSymbols, setEuroSymbols] = useState<{ id: string; link: d3.HierarchyPointLink<Node> }[]>([]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('lt-LT', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth;
        const height = Math.max(window.innerHeight * 0.7, 600);
        setDimensions({ width, height });
      }
    };
    window.addEventListener('resize', updateDimensions);
    updateDimensions();
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const mps = await getMPs();
        const transactions = await getTransactions(filters);

        const president: Node = {
          id: 'president',
          name: 'Gitanas Nausėda',
          type: 'president',
          photoUrl: 'https://www.lrs.lt/sip/getPhoto?docId=6cd10fc7-f3e9-4d17-9b0d-4c6a879e2af0',
          children: [],
        };

        const mpMap = new Map<string, Transaction[]>();
        transactions.forEach(transaction => {
          const mpName = transaction.mpName || transaction.mp_name || '';
          if (!mpMap.has(mpName)) {
            mpMap.set(mpName, []);
          }
          mpMap.get(mpName)?.push(transaction);
        });

        mps.forEach(mp => {
          const mpTransactions = mpMap.get(mp.name) || [];
          const totalAmount = mpTransactions.reduce((sum, t) => sum + t.amount, 0);

          if (mpTransactions.length === 0) return;

          const mpNode: Node = {
            id: `mp-${mp.id}`,
            name: mp.name,
            type: 'mp',
            photoUrl: mp.photo_url || mp.photoUrl,
            committee: mp.committee,
            amount: totalAmount,
            children: [],
            parent: 'president',
          };

          // Group company transactions
          const companyMap = new Map<string, Transaction[]>();
          mpTransactions.forEach(transaction => {
            const company = transaction.company || '';
            if (!companyMap.has(company)) {
              companyMap.set(company, []);
            }
            companyMap.get(company)?.push(transaction);
          });

          // Create company nodes
          companyMap.forEach((companyTransactions, companyName) => {
            const totalCompanyAmount = companyTransactions.reduce((sum, t) => sum + t.amount, 0);
            // Check for suspicious activity (more than 3 transactions to same company)
            const suspicious = companyTransactions.length > 3;
            
            mpNode.children?.push({
              id: `company-${companyName.replace(/\s/g, '-')}-${mp.id}`,
              name: companyName,
              type: 'company',
              amount: totalCompanyAmount,
              parent: `mp-${mp.id}`,
              suspicious,
              suspiciousReason: suspicious ? 'Frequent interactions' : undefined
            });
          });

          president.children?.push(mpNode);
        });

        // Set current MP as selected if provided
        if (currentMP) {
          setSelectedNodes(new Set([`mp-${currentMP.id}`]));
        }

        setData(president);
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [filters, currentMP]);

  useEffect(() => {
    if (!data || !svgRef.current || !inView) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const { width, height } = dimensions;
    const centerX = width / 2;
    const centerY = height / 2;
    
    const radius = Math.min(width, height) / 2 - 100;
    const presidentRadius = 60;
    const mpRadius = 32;
    const companyRadius = 24;

    const treeLayout = d3.tree<Node>()
      .size([2 * Math.PI, radius])
      .separation((a, b) => (a.parent === b.parent ? 1 : 2) / a.depth);
    
    const rootWithPosition = treeLayout(d3.hierarchy(data));
    
    const g = svg.append('g')
      .attr('transform', `translate(${centerX},${centerY})`)
      .attr('class', 'radial-tree');
    
    const links = g.append('g')
      .attr('class', 'links')
      .selectAll('path')
      .data(rootWithPosition.links())
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('d', d3.linkRadial()
        .angle(d => d.x)
        .radius(d => d.y)
      )
      .style('stroke', '#1E88E5')
      .style('stroke-width', 1);

    // Create gradients for links
    const defs = svg.append('defs');
    
    // Yellow to green gradient
    defs.append('linearGradient')
      .attr('id', 'lt-gradient-0')
      .attr('gradientUnits', 'userSpaceOnUse')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%')
      .selectAll('stop')
      .data([
        { offset: '0%', color: '#FFB915' }, // Lithuanian yellow
        { offset: '100%', color: '#006A44' } // Lithuanian green
      ])
      .enter()
      .append('stop')
      .attr('offset', function(d: { offset: string }) { return d.offset; })
      .attr('stop-color', function(d: { color: string }) { return d.color; });
    
    // Green to red gradient
    defs.append('linearGradient')
      .attr('id', 'lt-gradient-1')
      .attr('gradientUnits', 'userSpaceOnUse')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%')
      .selectAll('stop')
      .data([
        { offset: '0%', color: '#006A44' }, // Lithuanian green
        { offset: '100%', color: '#C1272D' } // Lithuanian red
      ])
      .enter()
      .append('stop')
      .attr('offset', function(d: { offset: string }) { return d.offset; })
      .attr('stop-color', function(d: { color: string }) { return d.color; });
    
    // Red to yellow gradient
    defs.append('linearGradient')
      .attr('id', 'lt-gradient-2')
      .attr('gradientUnits', 'userSpaceOnUse')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%')
      .selectAll('stop')
      .data([
        { offset: '0%', color: '#C1272D' }, // Lithuanian red
        { offset: '100%', color: '#FFB915' } // Lithuanian yellow
      ])
      .enter()
      .append('stop')
      .attr('offset', function(d: { offset: string }) { return d.offset; })
      .attr('stop-color', function(d: { color: string }) { return d.color; });
    
    // Add filter for glow effect
    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');
    
    filter.append('feGaussianBlur')
      .attr('stdDeviation', '3')
      .attr('result', 'blur');
    
    filter.append('feComposite')
      .attr('in', 'SourceGraphic')
      .attr('in2', 'blur')
      .attr('operator', 'over');
    
    // Create nodes
    const nodes = g.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(rootWithPosition.descendants())
      .enter()
      .append('g')
      .attr('transform', d => `translate(${d.y * Math.sin(d.x)},${-d.y * Math.cos(d.x)})`)
      .attr('class', d => `node node-${d.data.type} node-${d.data.id}`)
      .on('click', (event, d) => {
        if (d.data.type === 'mp' && d.data.id.startsWith('mp-')) {
          const mpId = parseInt(d.data.id.replace('mp-', ''));
          onMPSelect(mpId);
          
          // Update selected nodes
          setSelectedNodes(new Set([d.data.id]));
          
          // Add animation to the clicked node
          const node = event.currentTarget;
          node.classList.add('pulse-animation');
          setTimeout(() => {
            node.classList.remove('pulse-animation');
          }, 1000);
        }
      })
      .on('mouseenter', (_, d) => setHoveredNode(d.data))
      .on('mouseleave', () => setHoveredNode(null));
    
    // Add circles to nodes
    nodes.each(function(this: SVGGElement, d) {
      const group = d3.select(this);
      const nodeType = d.data.type;
      let radius: number;
      
      switch (nodeType) {
        case 'taxpayer':
          radius = 15;
          break;
        case 'president':
          radius = presidentRadius;
          break;
        case 'mp':
          radius = mpRadius;
          break;
        case 'company':
          radius = companyRadius;
          break;
        default:
          radius = 5;
      }
      
      // Main circle
      group.append('circle')
        .attr('r', radius)
        .attr('fill', () => {
          if (selectedNodes.has(d.data.id)) {
            switch (nodeType) {
              case 'taxpayer': return '#FFB915'; // Lithuanian yellow
              case 'president': return '#006A44'; // Lithuanian green
              case 'mp': return '#C1272D'; // Lithuanian red
              case 'company': return '#1A365D'; // Dark blue
              default: return '#718096'; // Gray
            }
          }
          
          switch (nodeType) {
            case 'taxpayer': return '#FFB915'; // Lithuanian yellow
            case 'president': return '#006A44'; // Lithuanian green
            case 'mp': return '#C1272D'; // Lithuanian red
            case 'company': return '#1A365D'; // Dark blue
            default: return '#718096'; // Gray
          }
        })
        .attr('stroke', () => selectedNodes.has(d.data.id) ? 'white' : 'none')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', () => selectedNodes.has(d.data.id) ? '2,2' : 'none')
        .attr('opacity', 0.8)
        .classed('node-circle', true);
      
      // Add specific icons/symbols based on node type
      switch (nodeType) {
        case 'taxpayer':
          // Money icon
          group.append('text')
            .attr('dy', 5)
            .attr('text-anchor', 'middle')
            .text('€')
            .attr('fill', 'white')
            .attr('font-weight', 'bold')
            .attr('font-size', '16px');
          break;
          
        case 'president':
          // Crown icon
          group.append('text')
            .attr('dy', 5)
            .attr('text-anchor', 'middle')
            .text('👑')
            .attr('font-size', '14px');
          break;
          
        case 'mp':
          // Parliament icon
          group.append('text')
            .attr('dy', 5)
            .attr('text-anchor', 'middle')
            .text('🏛️')
            .attr('font-size', '10px');
          break;
          
        case 'company':
          // Building icon
          group.append('text')
            .attr('dy', 5)
            .attr('text-anchor', 'middle')
            .text('🏢')
            .attr('font-size', '8px');
          break;
      }
      
      // Add labels
      group.append('text')
        .attr('dy', nodeType === 'company' ? -10 : -15)
        .attr('text-anchor', 'middle')
        .text(() => {
          // Truncate long names
          const name = d.data.name;
          return name.length > 15 ? name.substr(0, 12) + '...' : name;
        })
        .attr('fill', 'white')
        .attr('font-size', () => {
          switch (nodeType) {
            case 'president': return '14px';
            case 'mp': return '10px';
            default: return '8px';
          }
        })
        .attr('opacity', () => selectedNodes.has(d.data.id) ? 1 : 0.7)
        .attr('pointer-events', 'none');
      
      // Add amount labels for selected nodes
      if (selectedNodes.has(d.data.id) && d.data.amount) {
        group.append('text')
          .attr('dy', radius + 15)
          .attr('text-anchor', 'middle')
          .text(() => formatCurrency(d.data.amount || 0))
          .attr('fill', 'white')
          .attr('font-weight', 'bold')
          .attr('font-size', '12px')
          .attr('opacity', 0.9)
          .attr('pointer-events', 'none');
      }
    });
    
    // Prepare euro symbols for animation
    if (selectedNodes.size > 0) {
      const euroLinks: { id: string; link: d3.HierarchyPointLink<Node> }[] = [];
      
      rootWithPosition.links().forEach(link => {
        if (selectedNodes.has(link.target.data.id) || 
            (link.target.parent && selectedNodes.has(link.target.parent.data.id))) {
          // Create multiple euros per link
          for (let i = 0; i < 3; i++) {
            euroLinks.push({
              id: `euro-${link.target.data.id}-${i}`,
              link
            });
          }
        }
      });
      
      setEuroSymbols(euroLinks);
    } else {
      setEuroSymbols([]);
    }
  }, [data, dimensions, inView, selectedNodes, onMPSelect]);

  // Create euro animation component
  const EuroSymbol = ({ id, link }: { id: string; link: d3.HierarchyPointLink<Node> }) => {
    // Calculate path from source to target
    const angle1 = link.source.x;
    const angle2 = link.target.x;
    const radius1 = link.source.y;
    const radius2 = link.target.y;
    
    // Convert to Cartesian coordinates
    const x1 = radius1 * Math.sin(angle1);
    const y1 = -radius1 * Math.cos(angle1);
    const x2 = radius2 * Math.sin(angle2);
    const y2 = -radius2 * Math.cos(angle2);
    
    // Generate random delay
    const delay = Math.random() * 2;
    const duration = 3 + Math.random() * 2;
    
    return (
      <motion.g
        initial={{ x: x1, y: y1, opacity: 0, scale: 0.5 }}
        animate={{ 
          x: x2, 
          y: y2, 
          opacity: [0, 1, 1, 0],
          scale: [0.5, 1, 1, 0.5]
        }}
        transition={{ 
          duration: duration,
          delay: delay,
          repeat: Infinity,
          repeatDelay: 1,
          ease: "linear"
        }}
        key={id}
      >
        <text
          dy="0.35em"
          textAnchor="middle"
          fill="#FFD700"
          fontSize="14px"
          fontWeight="bold"
          style={{ textShadow: '0 0 3px rgba(0,0,0,0.8)' }}
        >
          €
        </text>
      </motion.g>
    );
  };

  return (
    <div className="relative w-full h-full" ref={containerRef}>
      <div ref={ref} className="w-full h-full">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm z-10 rounded-xl">
            <div className="flex items-center space-x-2">
              <svg className="animate-spin h-8 w-8 text-lt-yellow" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span className="text-white font-medium">Kraunama...</span>
            </div>
          </div>
        )}
        
        <svg 
          ref={svgRef} 
          className="w-full h-full"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Euro symbols */}
          <g transform={`translate(${dimensions.width / 2}, ${dimensions.height / 2})`}>
            {euroSymbols.map(({ id, link }) => (
              <EuroSymbol key={id} id={id} link={link} />
            ))}
          </g>
        </svg>
        
        {/* Tooltip */}
        {hoveredNode && (
          <div 
            className="absolute bg-gray-800 text-white p-4 rounded-lg shadow-lg border border-lt-blue z-20 pointer-events-none"
            style={{
              left: `${dimensions.width / 2 + 20}px`,
              top: `${dimensions.height / 4}px`,
              maxWidth: '250px'
            }}
          >
            <h3 className="font-bold text-lg mb-1">{hoveredNode.name}</h3>
            {hoveredNode.amount && (
              <p className="text-sm">
                <span className="text-lt-yellow font-medium">Suma:</span> {formatCurrency(hoveredNode.amount)}
              </p>
            )}
            {hoveredNode.suspicious && (
              <p className="text-sm mt-1">
                <span className="text-lt-red font-medium">Įtartina:</span> {hoveredNode.suspiciousReason}
              </p>
            )}
            <p className="text-xs text-gray-300 mt-2">
              {hoveredNode.type === 'mp' && 'Spustelėkite, kad pamatytumėte detales'}
            </p>
          </div>
        )}
        
        <style jsx>{`
          @keyframes pulse {
            0% { transform: scale(1); opacity: 0.8; }
            50% { transform: scale(1.1); opacity: 1; }
            100% { transform: scale(1); opacity: 0.8; }
          }
          
          :global(.pulse-animation) {
            animation: pulse 0.5s ease-in-out;
          }
          
          :global(.node:hover .node-circle) {
            filter: brightness(1.2);
            stroke: white;
            stroke-width: 2px;
          }
        `}</style>
      </div>
    </div>
  );
};

export default RadialTreeVisualization; 