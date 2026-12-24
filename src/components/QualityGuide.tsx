import { Info } from 'lucide-react';
import { AQI_CATEGORIES } from '../lib/constants/aqiCategories';

// Renders the AQI scale so the number shown in the Air Quality card can be
// interpreted. Uses the same categories that drive the computed AQI value.
export default function QualityGuide() {
  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center gap-2 mb-2">
        <Info className="h-5 w-5 text-green-600" aria-hidden="true" />
        <h2 className="text-xl font-bold">Air Quality Index (AQI) Guide</h2>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        The AQI runs from 0 to 500 — the higher the value, the greater the health risk.
      </p>

      <ul className="space-y-3">
        {AQI_CATEGORIES.map((category) => (
          <li key={category.name} className="flex items-start gap-3">
            <span
              className="mt-1 h-4 w-4 shrink-0 rounded-full border border-gray-300"
              style={{ backgroundColor: category.color }}
              aria-hidden="true"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-gray-900">{category.name}</span>
                <span className="text-xs text-gray-500">
                  {category.min}–{category.max}
                </span>
              </div>
              <p className="text-sm text-gray-600">{category.description}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-xs text-gray-500">
        Categories follow the US EPA Air Quality Index scale — the same scale used to compute the AQI shown above.
      </p>
    </div>
  );
}
