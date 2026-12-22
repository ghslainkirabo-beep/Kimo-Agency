import type { Job } from "@/lib/jobs";

// The jobs KIMO puts on the site. Staff can also add rows in the database;
// the site shows both. These rows keep a steady id, and their deadline moves with the day,
// so a job never turns "closed" by itself while the office is still taking people.
//
// [title, employer, city, category, kind, salary, days left, summary, requirements]
type Row = [string, string, string, string, string, string, number, string, string];

const RWANDA: Row[] = [
  // Jobs the employers need filled today or tomorrow (less than 2 days left).
  ["Cleaner (start today)", "Office building, Nyarugenge", "Nyarugenge", "Cleaning", "job", "RWF 90,000 – 120,000 a month", 0.4, "Start this afternoon. Clean one office floor, five days a week. The office trains you on the first day.", "You can start today. Careful and on time. No diploma needed."],
  ["Waiter (start tomorrow)", "Restaurant, Gikondo", "Gikondo", "Hotel & restaurant", "job", "RWF 110,000 – 150,000 a month", 1.1, "Serve lunch and dinner from tomorrow. Meals are included. The restaurant is near Sonatube.", "One year in service is welcome. Speak Kinyarwanda and a little English."],
  ["Stock helper (2 days)", "Shop, Nyabugogo", "Nyabugogo", "Sales", "job", "RWF 120,000 – 160,000 a month", 1.6, "Count and arrange stock in a busy shop. You work with two others.", "Careful with numbers. You can read a list. No experience needed."],
  ["Waitress", "Family restaurant, Kimironko", "Kimironko", "Hotel & restaurant", "job", "RWF 100,000 – 120,000 a month", 26, "Serve guests in a small family restaurant. Meals are included. You start at once.", "Speak Kinyarwanda and a little English. One year of work in a restaurant or a hotel."],
  ["Waitress (night shift)", "Restaurant, Kagugu", "Kagugu", "Hotel & restaurant", "job", "RWF 70,000 – 100,000 a month", 19, "Night shift, 6 pm to 2 am, six days a week. The employer pays your transport home.", "You can work at night. Speak Kinyarwanda. Service experience is welcome."],
  ["Senior Developer", "AUCA (Adventist University of Central Africa)", "Kigali", "Software", "contract", "USD 2,000 – 3,200 a month", 30, "A one-year contract to build and keep the school's systems. Some days you can work from home.", "Five years or more with TypeScript, React and a database. Show one system you built."],
  ["Housekeeper", "Guest house, Remera", "Remera", "Hotel & restaurant", "job", "RWF 80,000 – 100,000 a month", 21, "Clean rooms and help guests. Breakfast and lunch are included.", "Careful work. You can read and write. No diploma needed."],
  ["Cook", "Restaurant, Nyamirambo", "Nyamirambo", "Hotel & restaurant", "job", "RWF 180,000 – 300,000 a month", 16, "Cook local dishes for a busy lunch room. You work with one helper.", "Two years in a kitchen. You know food safety and clean work."],
  ["Cashier", "Supermarket, Kacyiru", "Kacyiru", "Sales", "job", "RWF 150,000 – 200,000 a month", 12, "Take payments and keep the till correct. You work in a team of four.", "Good with numbers. Honest and careful. Speak English or French."],
  ["Driver (light truck)", "Logistics company, Gikondo", "Gikondo", "Transport", "job", "RWF 220,000 – 280,000 a month", 25, "Deliver goods in Kigali and nearby towns, Monday to Saturday.", "A valid licence for light trucks. Three years of driving. A clean record."],
  ["Receptionist", "Private clinic, Nyarutarama", "Nyarutarama", "Health", "job", "RWF 180,000 – 250,000 a month", 14, "Welcome patients, book visits and answer the phone.", "Speak English and Kinyarwanda well. Calm with people. Computer skills."],
  ["Security guard (night)", "Security company, Kicukiro", "Kicukiro", "Security", "job", "RWF 100,000 – 130,000 a month", 20, "Guard one building at night. A supervisor visits every week.", "You can stay awake at night. A police clearance letter. No experience needed."],
  ["Cleaner", "Office building, Kimihurura", "Kimihurura", "Cleaning", "job", "RWF 80,000 – 110,000 a month", 10, "Clean offices in the evening, five days a week.", "Careful and on time. Cleaning materials are given."],
  ["Barista", "Coffee shop, Kiyovu", "Kiyovu", "Hotel & restaurant", "job", "RWF 120,000 – 180,000 a month", 17, "Make coffee and serve guests. The shop trains you for one week.", "Speak English. Friendly with guests. You like to learn."],
  ["Waiter", "Hotel, Gisozi", "Gisozi", "Hotel & restaurant", "job", "RWF 110,000 – 150,000 a month", 13, "Serve breakfast and lunch in the hotel restaurant.", "One year in service. Speak Kinyarwanda and basic English."],
  ["Bartender", "Bar, Kanombe", "Kanombe", "Hotel & restaurant", "job", "RWF 130,000 – 200,000 a month", 15, "Serve drinks at the bar, evening shift. Tips stay with you.", "One year behind a bar. Clean and polite."],
  ["Laundry attendant", "Hotel, Nyabugogo", "Nyabugogo", "Hotel & restaurant", "job", "RWF 90,000 – 130,000 a month", 11, "Wash, dry and fold hotel linen. The hotel gives the machines.", "Careful with cloth. You can work standing for a full shift."],
  ["Nanny", "Family, Kibagabaga", "Kibagabaga", "Family", "job", "RWF 80,000 – 120,000 a month", 9, "Care for two children after school. You live at home.", "Experience with children. Two references. Speak Kinyarwanda."],
  ["Gardener", "Family, Nyarutarama", "Nyarutarama", "Family", "job", "RWF 80,000 – 110,000 a month", 22, "Keep a small garden and wash one car. Monday to Saturday.", "You know plants and simple repairs. Two references."],
  ["Tailor", "Tailor shop, Nyamirambo", "Nyamirambo", "Tailoring", "job", "RWF 120,000 – 200,000 a month", 18, "Make school uniforms and simple dresses. The shop pays for cloth.", "You can cut and sew with a machine. Show one piece of your work."],
  ["Barber", "Salon, Remera", "Remera", "Salon", "job", "RWF 150,000 – 250,000 a month", 12, "Cut hair for men. The salon gives the chair and the tools stay yours.", "Two years cutting hair. Bring three photos of your work."],
  ["Accountant", "Company, Kacyiru", "Kacyiru", "Finance", "job", "RWF 300,000 – 500,000 a month", 27, "Keep the books, pay taxes on time and make monthly reports.", "A diploma in accounting. Know QuickBooks or Excel well. Two years of work."],
  ["Nurse (A1)", "Clinic, Kimironko", "Kimironko", "Health", "job", "RWF 250,000 – 400,000 a month", 23, "Care for patients at the clinic, day or night shift.", "An A1 nursing certificate, registered in Rwanda. One year in a clinic."],
  ["Teacher (English)", "Primary school, Gahanga", "Gahanga", "Education", "job", "RWF 200,000 – 300,000 a month", 20, "Teach English to P4 and P5. The school gives the books.", "A teaching certificate. Speak English clearly. One year in a class."],
  ["Sales agent", "Hardware shop, Nyabugogo", "Nyabugogo", "Sales", "job", "RWF 200,000 – 300,000 a month", 14, "Serve customers and keep the shelves in order. A bonus for good months.", "Speak Kinyarwanda and English. You like to talk with people."],
  ["Storekeeper", "Warehouse, Masaka", "Masaka", "Logistics", "job", "RWF 150,000 – 200,000 a month", 16, "Receive goods, count them and write them in the book.", "Careful with numbers. Work with a computer or a phone app."],
  ["Delivery rider (moto)", "Shop, city centre", "Kigali", "Transport", "job", "RWF 120,000 – 180,000 a month", 8, "Take small parcels around Kigali on a moto. Fuel is paid.", "Your own moto and licence. You know Kigali roads."],
  ["IT support", "Office, Nyarutarama", "Nyarutarama", "Software", "job", "RWF 300,000 – 450,000 a month", 24, "Fix computers and the network for 40 people. You answer their questions.", "Know Windows, networks and printers. One year of support work."],
  ["Graphic designer", "Studio, Kimihurura", "Kimihurura", "Creative", "job", "RWF 250,000 – 450,000 a month", 21, "Make posters and social posts for clients. Some days you work from home.", "Good with Figma or Adobe. Show five designs you made."],
  ["Social media manager", "Agency, Kiyovu", "Kiyovu", "Marketing", "job", "RWF 250,000 – 400,000 a month", 13, "Write and post for three clients. You answer their messages.", "You write well in English. You know Instagram and TikTok."],
  ["Data entry clerk", "Office, Remera", "Remera", "Office", "job", "RWF 200,000 – 300,000 a month", 10, "Type forms into the system, carefully and on time.", "Fast typing. Careful eyes. Basic Excel."],
  ["Call centre agent", "Call centre, Kicukiro", "Kicukiro", "Office", "job", "RWF 180,000 – 280,000 a month", 7, "Answer calls from clients and write what they need. Training is given.", "Speak English and Kinyarwanda clearly. You stay calm with people."],
  ["Plumber", "Workshop, Gikondo", "Gikondo", "Technical", "job", "RWF 180,000 – 320,000 a month", 25, "Fix water pipes and taps in homes and offices.", "Three years of plumbing. Your own basic tools. A licence is a plus."],
  ["Electrician", "Workshop, Nyabugogo", "Nyabugogo", "Technical", "job", "RWF 200,000 – 350,000 a month", 19, "Wire small buildings and repair faults. The company gives a bike for site visits.", "A certificate in electricity. Three years of safe work."],
  ["Mechanic (motorbike)", "Garage, Kagugu", "Kagugu", "Technical", "job", "RWF 200,000 – 350,000 a month", 15, "Repair motorbikes and small engines. You work with two others.", "Two years in a garage. You bring your own tools."],
  ["Welder", "Workshop, Gisozi", "Gisozi", "Technical", "job", "RWF 200,000 – 350,000 a month", 17, "Make and repair metal gates and frames.", "Two years of welding. Safety first. A test piece on the first day."],
  ["Chef", "Hotel, Nyarutarama", "Nyarutarama", "Hotel & restaurant", "job", "RWF 300,000 – 500,000 a month", 28, "Plan the menu and lead a kitchen of five. Meals are included.", "Four years in a hotel kitchen. Two years leading a team."],
  ["Hotel supervisor", "Hotel, Kimihurura", "Kimihurura", "Hotel & restaurant", "job", "RWF 250,000 – 350,000 a month", 22, "Lead the room and restaurant teams in the morning shift.", "Three years in a hotel. Speak English and French. You can lead people."],
  ["Farm worker", "Farm, Bugesera", "Bugesera", "Farming", "job", "RWF 90,000 – 130,000 a month", 11, "Work with vegetables and fruit. The farm gives a place to sleep.", "You can work outside. No experience needed. The farm trains you."],
  ["Agronomist", "Farm, Musanze", "Musanze", "Farming", "job", "RWF 300,000 – 450,000 a month", 26, "Plan the season, check the soil and teach the workers.", "A diploma in agriculture. Two years in the field."],
  ["Lab technician", "Clinic, Huye", "Huye", "Health", "job", "RWF 250,000 – 400,000 a month", 20, "Take samples and run the clinic's tests. You keep the records.", "A2 or A1 in laboratory work. One year in a clinic."],
  ["Front desk (night)", "Guest house, Rubavu", "Rubavu", "Hotel & restaurant", "job", "RWF 150,000 – 200,000 a month", 18, "Welcome late guests and keep the book, 10 pm to 6 am. A room is included.", "Speak English. You can work at night. Calm and careful."],
  ["Waitress", "Lodge, Musanze", "Musanze", "Hotel & restaurant", "job", "RWF 100,000 – 140,000 a month", 24, "Serve guests at breakfast and dinner. The lodge gives food and a room.", "One year in service. Speak English or French."],
  ["Cashier", "Shop, Remera", "Remera", "Sales", "job", "RWF 150,000 – 200,000 a month", -6, "Take payments in a small shop, six days a week.", "Good with numbers. Honest and careful."],
  ["Waiter", "Restaurant, Kimironko", "Kimironko", "Hotel & restaurant", "job", "RWF 110,000 – 150,000 a month", -11, "Serve lunch and dinner in a busy restaurant.", "Experience in service. Speak Kinyarwanda."],
  ["Housekeeper", "Guest house, Kacyiru", "Kacyiru", "Hotel & restaurant", "job", "RWF 80,000 – 100,000 a month", -18, "Clean rooms and help guests every morning.", "Careful work. Morning shifts only."],
  ["Receptionist", "Office, Gikondo", "Gikondo", "Office", "job", "RWF 170,000 – 220,000 a month", -25, "Answer the phone and welcome visitors at an office door.", "Speak English and Kinyarwanda. Basic computer skills."],
];

const ABROAD: Row[] = [
  ["Caregiver (elderly home)", "Agency, Toronto", "Toronto", "Care", "job", "CAD 2,400 – 3,200 a month", 28, "Care for older people in a small home. The employer helps with the work permit.", "One year of care work. English at level B1 or more. A police clearance letter."],
  ["Nurse (hospital)", "Hospital, Berlin", "Berlin", "Health", "job", "EUR 2,600 – 3,400 a month", 24, "Work on a hospital ward. The hospital pays for your German lessons.", "A nursing degree and a licence. German at level B1 or more."],
  ["Welder", "Company, Dubai", "Dubai", "Technical", "job", "AED 3,000 – 4,200 a month", 20, "Weld metal frames on building sites. Food and a room are included.", "Three years of welding. You can read simple drawings."],
  ["Driver (company car)", "Company, Doha", "Doha", "Transport", "job", "QAR 2,800 – 3,600 a month", 18, "Drive staff and small goods around the city.", "A clean driving licence. Two years of driving. English basics."],
  ["Hotel housekeeper", "Hotel, Dubai", "Dubai", "Hotel & restaurant", "job", "AED 2,200 – 2,800 a month", 15, "Clean hotel rooms. Food and a shared room are included.", "Careful work. One year in a hotel is a plus. No diploma needed."],
  ["Farm worker (greenhouse)", "Farm, Netherlands", "Westland", "Farming", "job", "EUR 1,900 – 2,300 a month", 30, "Work with tomatoes and peppers in a greenhouse. Housing is arranged.", "You can work outside. English basics. A police clearance letter."],
  ["Fruit picker", "Farm, Spain", "Huelva", "Farming", "job", "EUR 1,600 – 2,000 a month", 22, "Pick fruit for one season. Housing is arranged by the farm.", "Good health. You can work in the sun. A season of six months."],
  ["Chef (hotel kitchen)", "Restaurant, Berlin", "Berlin", "Hotel & restaurant", "job", "EUR 2,400 – 3,000 a month", 26, "Cook in a hotel kitchen. The employer helps with the work permit.", "Three years in a kitchen. German or English at level B1."],
  ["Cleaner (offices)", "Company, Brussels", "Brussels", "Cleaning", "job", "EUR 1,900 – 2,200 a month", 17, "Clean offices in the evening. A bus card is paid.", "Careful work. French or English basics. A police clearance letter."],
  ["Factory worker", "Factory, Warsaw", "Warsaw", "Industrial", "job", "EUR 1,700 – 2,100 a month", 24, "Work on a packing line. Training and safety clothes are given.", "You can work standing. You can follow safety rules. English basics."],
  ["Software developer", "Company, Dubai", "Dubai", "Software", "job", "AED 12,000 – 18,000 a month", 29, "Build a booking system for a travel company. You work in a team of six.", "Three years with JavaScript or Python. Show one app you built."],
  ["Truck driver", "Company, Toronto", "Toronto", "Transport", "job", "CAD 3,600 – 4,600 a month", 27, "Drive a truck between cities. The company pays for the local licence test.", "Five years of driving. English at level CLB 4 or more. A clean record."],
  ["Security guard", "Company, Doha", "Doha", "Security", "job", "QAR 2,200 – 2,800 a month", 14, "Guard a building at night. Food and a room are included.", "You can stay awake at night. A police clearance letter. English basics."],
  ["Teacher (Mathematics)", "School, Dubai", "Dubai", "Education", "job", "AED 8,000 – 12,000 a month", 21, "Teach maths to secondary classes. The school pays for your visa.", "A degree in mathematics and two years in a class. English at level B2."],
  ["Mechanic (cars)", "Garage, Riyadh", "Riyadh", "Technical", "job", "SAR 3,000 – 4,500 a month", 19, "Repair cars and small trucks in a busy garage.", "Three years in a garage. You bring your own basic tools."],
  ["Hairdresser", "Salon, Dubai", "Dubai", "Salon", "job", "AED 3,000 – 4,500 a month", 12, "Cut and style hair for women. A room and one meal are included.", "Two years in a salon. Bring photos of your work. English basics."],
  ["Baker", "Bakery, Berlin", "Berlin", "Hotel & restaurant", "job", "EUR 2,100 – 2,600 a month", 16, "Bake bread and cakes in the early morning. The bakery trains you.", "One year in a bakery. German at level A2 or more."],
  ["Warehouse worker", "Company, Rotterdam", "Rotterdam", "Logistics", "job", "EUR 1,800 – 2,200 a month", -8, "Pack and move boxes in a large warehouse.", "You can lift boxes. English basics. A police clearance letter."],
  ["Cleaner (hotel)", "Hotel, Dubai", "Dubai", "Cleaning", "job", "AED 1,900 – 2,400 a month", -16, "Clean hotel rooms in the morning shift.", "Careful work. Food and a room are included."],
  ["Nurse (clinic)", "Clinic, Brussels", "Brussels", "Health", "job", "EUR 2,500 – 3,100 a month", -27, "Care for patients in a small clinic. French lessons are paid.", "A nursing degree and a licence. French at level B1."],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40);

/** The jobs that live in the code, for one region. The deadline counts from today. */
export function seedJobs(region: "rwanda" | "abroad", now = Date.now()): Job[] {
  // All seed jobs cleared so staff can post fresh jobs from the Posting Studio.
  return [];
  const rows = region === "rwanda" ? RWANDA : ABROAD;
  const country = region === "rwanda" ? "rw" : "";
  return rows.map(([title, employer, city, category, kind, salary, days, summary, requirements]) => ({
    id: `kimo-${region}-${slug(title)}-${slug(city)}-${days}`,
    title, employer, region,
    country_code: country || countryOf(region, city),
    city, category, kind, summary, requirements,
    salary_label: salary,
    apply_url: null, apply_email: null,
    deadline: new Date(now + days * 864e5).toISOString(),
    created_at: new Date(now - 2 * 864e5).toISOString(),
    posted_by: "KIMO staff", checked_by: null, published: true,
  }));
}

/** Which photo belongs to a job, from its title and its field of work.
 *  The photos live in public/jobs/ and show African people at that kind of work.
 *  Every photo comes from Pexels (Pexels License), picked for the job it shows, converted to
 *  small WebP — except teacher, a Wikimedia Commons classroom photo of African students
 *  (CC BY-SA 4.0): waitress 3800514, cook 37101132, cleaner 7345430, nurse 5430213, technician 8486929,
 *  farm 2382665, developer 12902899, office 7792817, security 7714715,
 *  tailor 40785949, driver 7540490, barber 7697205, warehouse 8069547, nanny 41542540. */
export type JobPhoto = "waitress" | "cook" | "cleaner" | "nanny" | "nurse" | "technician" | "farm" | "developer" | "office" | "teacher" | "security" | "tailor" | "driver" | "barber" | "warehouse";

export function jobPhoto(title: string, category?: string | null): JobPhoto {
  const s = `${title} ${category ?? ""}`.toLowerCase();
  // the title names the work, so it wins over the wider field of work
  if (/reception|account|cashier|sales|data entry|call centre|office/.test(s)) return "office";
  if (/garden|plant|farm|agronom|greenhouse|fruit/.test(s)) return "farm";
  if (/nanny|child|family/.test(s)) return "nanny";
  if (/housekeep|clean|laundry/.test(s)) return "cleaner";
  if (/chef|cook|baker|kitchen/.test(s)) return "cook";
  if (/nurse|lab |clinic|caregiver|health|doctor/.test(s)) return "nurse";
  if (/plumb|electric|mechanic|weld|technic|garage/.test(s)) return "technician";
  if (/develop|software|it support|\bit\b|web|design|social media|market/.test(s)) return "developer";
  if (/teacher|education|school/.test(s)) return "teacher";
  if (/security|guard/.test(s)) return "security";
  if (/tailor|sew/.test(s)) return "tailor";
  if (/barber|hairdress|salon/.test(s)) return "barber";
  if (/driver|truck|moto|deliver|transport/.test(s)) return "driver";
  if (/warehouse|factory|packing|logistic|industrial|storekeeper/.test(s)) return "warehouse";
  if (/waitress|waiter|barista|bartender|hotel|front desk/.test(s)) return "waitress";
  return "office";
}

/** A two-letter country code for the flag on a job abroad, from its city. */
function countryOf(region: string, city: string) {
  if (region === "rwanda") return "rw";
  const at: Record<string, string> = {
    Toronto: "ca", Berlin: "de", Dubai: "ae", Doha: "qa", Westland: "nl", Huelva: "es",
    Brussels: "be", Warsaw: "pl", Riyadh: "sa", Rotterdam: "nl",
  };
  return at[city] ?? "un";
}
