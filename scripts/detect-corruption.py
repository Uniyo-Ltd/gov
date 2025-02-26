#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import json
import numpy as np
import pandas as pd
from datetime import datetime
import os
from typing import Dict, List, Tuple, Set
import matplotlib.pyplot as plt

def load_data() -> Tuple[pd.DataFrame, pd.DataFrame]:
    """Load MP and transaction data from JSON files"""
    print("Loading data files...")
    
    # Get the directory of the script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Navigate to the data directory
    data_dir = os.path.join(os.path.dirname(script_dir), 'data')
    
    # Load MPs data
    with open(os.path.join(data_dir, 'scraped-mps.json'), 'r', encoding='utf-8') as f:
        mps_data = json.load(f)
    
    # Load transactions data
    with open(os.path.join(data_dir, 'scraped-transactions.json'), 'r', encoding='utf-8') as f:
        transactions_data = json.load(f)
    
    # Convert to pandas DataFrames
    mps_df = pd.DataFrame(mps_data)
    transactions_df = pd.DataFrame(transactions_data)
    
    # Convert date strings to datetime objects
    transactions_df['date'] = pd.to_datetime(transactions_df['date'])
    
    print(f"Loaded {len(mps_df)} MPs and {len(transactions_df)} transactions")
    return mps_df, transactions_df

def detect_anomalies(transactions_df: pd.DataFrame) -> Dict:
    """Detect potential anomalies in transaction data"""
    results = {
        'high_value_transactions': [],
        'frequent_company_interactions': {},
        'mp_company_networks': [],
        'unusual_spending_patterns': [],
        'cross_committee_relationships': [],
        'suspicious_mp_ids': set()
    }
    
    # 1. High value transactions (top 5%)
    amount_threshold = transactions_df['amount'].quantile(0.95)
    high_value = transactions_df[transactions_df['amount'] > amount_threshold]
    
    # Convert to records and ensure JSON serializable
    high_value_records = []
    for record in high_value.to_dict('records'):
        # Convert any timestamps to string
        if 'date' in record and hasattr(record['date'], 'strftime'):
            record['date'] = record['date'].strftime('%Y-%m-%d')
        high_value_records.append(record)
    
    results['high_value_transactions'] = high_value_records
    for tx in high_value_records:
        if 'mpName' in tx:
            results['suspicious_mp_ids'].add(tx['mpName'])
    
    # 2. MPs with frequent interactions with same companies
    mp_company_counts = transactions_df.groupby(['mpName', 'company']).size().reset_index(name='count')
    frequent_interactions = mp_company_counts[mp_company_counts['count'] > 3]
    
    for _, row in frequent_interactions.iterrows():
        mp = row['mpName']
        company = row['company']
        count = row['count']
        
        if mp not in results['frequent_company_interactions']:
            results['frequent_company_interactions'][mp] = []
            
        results['frequent_company_interactions'][mp].append({
            'company': company,
            'count': int(count)
        })
        
        results['suspicious_mp_ids'].add(mp)
    
    # 3. Detect unusual temporal patterns
    # Group by MP and month
    transactions_df['month'] = transactions_df['date'].dt.to_period('M')
    monthly_spending = transactions_df.groupby(['mpName', 'month'])['amount'].sum().reset_index()
    
    # Calculate average and std dev for each MP
    mp_stats = monthly_spending.groupby('mpName')['amount'].agg(['mean', 'std']).reset_index()
    
    # Merge stats back to monthly spending
    monthly_spending = monthly_spending.merge(mp_stats, on='mpName')
    
    # Calculate z-scores
    monthly_spending['z_score'] = (monthly_spending['amount'] - monthly_spending['mean']) / monthly_spending['std']
    
    # Flag unusual months (z-score > 2)
    unusual_months = monthly_spending[monthly_spending['z_score'].abs() > 2]
    
    for _, row in unusual_months.iterrows():
        mp = row['mpName']
        # Convert period to string format
        month = row['month'].strftime('%Y-%m')
        amount = row['amount']
        z_score = row['z_score']
        
        results['unusual_spending_patterns'].append({
            'mp': mp,
            'month': month,
            'amount': float(amount),
            'z_score': float(z_score)
        })
        
        results['suspicious_mp_ids'].add(mp)
    
    # Convert suspicious_mp_ids set to list for JSON serialization
    results['suspicious_mp_ids'] = list(results['suspicious_mp_ids'])
    
    return results

class DateTimeEncoder(json.JSONEncoder):
    """Custom JSON encoder for datetime/period objects"""
    def default(self, obj):
        if isinstance(obj, (datetime, pd.Timestamp, pd.Period)):
            return obj.strftime('%Y-%m-%d')
        elif isinstance(obj, np.integer):
            return int(obj)
        elif isinstance(obj, np.floating):
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        else:
            return super().default(obj)

def generate_network_graph(transactions_df: pd.DataFrame, mps_df: pd.DataFrame) -> Dict:
    """Generate a network graph of MPs and companies for visualization"""
    
    # Create nodes for MPs
    mp_nodes = [{'id': mp, 'type': 'mp'} for mp in transactions_df['mpName'].unique()]
    
    # Create nodes for companies
    company_nodes = [{'id': company, 'type': 'company'} 
                    for company in transactions_df['company'].unique()]
    
    # Create edges between MPs and companies
    edges = []
    for _, tx in transactions_df.iterrows():
        edges.append({
            'source': tx['mpName'],
            'target': tx['company'],
            'value': float(tx['amount'])
        })
    
    return {
        'nodes': mp_nodes + company_nodes,
        'links': edges
    }

def main():
    print("Starting corruption detection analysis...")
    
    try:
        # Load data
        mps_df, transactions_df = load_data()
        
        # Detect anomalies
        results = detect_anomalies(transactions_df)
        
        # Generate network graph
        network = generate_network_graph(transactions_df, mps_df)
        
        # Save results
        output_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public')
        os.makedirs(output_dir, exist_ok=True)
        
        with open(os.path.join(output_dir, 'corruption-analysis.json'), 'w', encoding='utf-8') as f:
            json.dump(results, f, cls=DateTimeEncoder, ensure_ascii=False, indent=2)
        
        with open(os.path.join(output_dir, 'network-graph.json'), 'w', encoding='utf-8') as f:
            json.dump(network, f, cls=DateTimeEncoder, ensure_ascii=False, indent=2)
        
        # Generate some statistics
        print(f"Analysis complete. Found {len(results['suspicious_mp_ids'])} MPs with suspicious patterns")
        print(f"High value transactions: {len(results['high_value_transactions'])}")
        print(f"MPs with frequent company interactions: {len(results['frequent_company_interactions'])}")
        print(f"Unusual spending patterns: {len(results['unusual_spending_patterns'])}")
        
        print(f"Results saved to {output_dir}")
        
    except Exception as e:
        print(f"Error during corruption detection analysis: {e}")
        # Create empty results files to avoid breaking the frontend
        output_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public')
        os.makedirs(output_dir, exist_ok=True)
        
        with open(os.path.join(output_dir, 'corruption-analysis.json'), 'w', encoding='utf-8') as f:
            json.dump({
                "high_value_transactions": [],
                "frequent_company_interactions": {},
                "unusual_spending_patterns": [],
                "suspicious_mp_ids": []
            }, f, ensure_ascii=False, indent=2)
        
        with open(os.path.join(output_dir, 'network-graph.json'), 'w', encoding='utf-8') as f:
            json.dump({
                "nodes": [],
                "links": []
            }, f, ensure_ascii=False, indent=2)
        
        print("Created empty result files due to error")

if __name__ == "__main__":
    main() 