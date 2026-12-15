'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, MapPin, Sparkle, Users } from 'lucide-react';
import { SearchField } from '@/app/_shared/components/marketing/home/heroSearch/searchField';
import {
  CITY_OPTIONS,
  GUEST_OPTIONS,
  SEARCH_PARAMS,
  SERVICE_OPTIONS,
} from '@/app/_shared/components/marketing/home/heroSearch/searchOptions';
import type { SearchOption } from '@/app/_shared/components/marketing/home/heroSearch/searchOptions';
import { CtaButton } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { DatePicker } from '@/app/_shared/components/ui/datePicker/datePicker';
import { formatDate } from '@/app/_shared/components/ui/dateTimePicker/dateTimePicker';
import { Dropdown } from '@/app/_shared/components/ui/dropdown/dropdown';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import styles from './heroSearch.module.scss';

interface OptionFieldProps {
  label: string;
  options: readonly SearchOption[];
  value: SearchOption;
  onChange: (option: SearchOption) => void;
}

const OptionDropdown = ({ label, options, value, onChange }: OptionFieldProps) => (
  <Dropdown<SearchOption>
    label={label}
    items={options}
    selectedItem={value}
    onSelect={onChange}
    searchable={false}
    className={styles.dropdown}
  />
);

/** The hero's search panel. Static options; submitting opens the search page. */
export const HeroSearch = () => {
  const router = useRouter();
  const [service, setService] = useState(SERVICE_OPTIONS[0]);
  const [city, setCity] = useState(CITY_OPTIONS[0]);
  const [date, setDate] = useState<string | null>(null);
  const [guests, setGuests] = useState(GUEST_OPTIONS[0]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (service.id) params.set(SEARCH_PARAMS.service, service.id);
    if (city.id) params.set(SEARCH_PARAMS.city, city.id);
    if (date) params.set(SEARCH_PARAMS.date, date);
    if (guests.id) params.set(SEARCH_PARAMS.guests, guests.id);
    params.set(SEARCH_PARAMS.browse, '1');
    router.push(`${ROUTES.search}?${params.toString()}`);
  };

  return (
    <form role="search" aria-label="Find a provider" className={styles.widget} onSubmit={handleSubmit}>
      <div className={styles.fields}>
        <SearchField icon={Sparkle} label="Service" empty={!service.id}>
          <OptionDropdown label="Service" options={SERVICE_OPTIONS} value={service} onChange={setService} />
        </SearchField>
        <SearchField icon={MapPin} label="Where" empty={!city.id}>
          <OptionDropdown label="Where" options={CITY_OPTIONS} value={city} onChange={setCity} />
        </SearchField>
        <SearchField icon={CalendarDays} label="When" hint="optional" empty={!date}>
          <DatePicker
            label="When (optional)"
            value={date}
            onChange={setDate}
            minDate={formatDate(new Date())}
            placeholder="Any date"
            className={styles.date}
          />
        </SearchField>
        <SearchField icon={Users} label="Guests" empty={!guests.id}>
          <OptionDropdown label="Guests" options={GUEST_OPTIONS} value={guests} onChange={setGuests} />
        </SearchField>
      </div>
      <CtaButton type="submit" size="lg" fullWidth>
        Search Providers
      </CtaButton>
    </form>
  );
};
