import { useState, useEffect } from 'react';
import { cySupabase } from '../supabase';

export default function FamilyTreeEditable() {
  const [cyFamilyMembers, setCyFamilyMembers] = useState([]);

  useEffect(() => {
    fetchFamilyMembers();
  }, []);

  const fetchFamilyMembers = async () => {
    const { data, error } = await cySupabase
      .from('family_members')
      .select('*');
    
    if (error) {
      console.error('Error:', error);
    } else {
      setCyFamilyMembers(data);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-3xl font-bold text-center mb-8">Family Tree - Learning Editable Version</h1>
      
      <div className="max-w-4xl mx-auto">
        <h2 className="text-xl font-semibold mb-4">Family Members:</h2>
        
        {cyFamilyMembers.map(person => (
          <div key={person.id} className="bg-white p-4 mb-4 rounded-lg shadow">
            <h3 className="font-semibold text-lg">{person.name}</h3>
            <p className="text-gray-600">Gender: {person.gender}</p>
            <p className="text-gray-500 text-sm">ID: {person.id}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
