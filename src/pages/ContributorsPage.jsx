import React from 'react';
import { Link } from 'react-router-dom';
import UserBadge from '../components/ui/UserBadge';
import data from '../data/sponsors-contributors.json';

const ContributorsPage = () => {
  const contributors = data.filter(user => user.type === 'contributor').sort((a, b) => b.contributionCount - a.contributionCount);

  return (
    <div className="container mx-auto max-w-5xl">
      <header className="text-center mb-8">
        <Link to="/">
          <h1 className="text-6xl font-bold text-primary mb-2 pb-2">Sorogan</h1>
        </Link>
        <p className="text-lg text-gray-600 dark:text-gray-300 mb-4">Belajar Membaca dan Memahami Teks Arab Gundul</p>
        <hr className="border-gray-300 dark:border-gray-700 max-w-md mx-auto" />
        <h2 className="text-2xl font-bold mt-4 text-primary">Para Kontributor</h2>
      </header>
      <div className="flex flex-wrap justify-center gap-4">
        {contributors.map(user => (
          <UserBadge key={user.id} user={user} />
        ))}
      </div>
    </div>
  );
};

export default ContributorsPage;
