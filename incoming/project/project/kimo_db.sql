-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 15, 2026 at 02:42 PM
-- Server version: 10.4.27-MariaDB
-- PHP Version: 8.1.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `kimo_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `id` int(11) NOT NULL,
  `full_name` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `admins`
--

INSERT INTO `admins` (`id`, `full_name`, `email`, `password_hash`, `status`, `created_at`) VALUES
(1, 'moise', 'moise@mail.com', '$2y$10$DAhMLibo/K6EUcrG7iZ5MO2rFezTBSQs2svVb9w0Zodcg4gmZSltW', 'active', '2026-11-29 12:25:05');

-- --------------------------------------------------------

--
-- Table structure for table `applications`
--

CREATE TABLE `applications` (
  `id` int(11) NOT NULL,
  `job_id` int(11) NOT NULL,
  `job_seeker_id` int(11) NOT NULL,
  `cover_letter` text DEFAULT NULL,
  `status` enum('pending','reviewed','shortlisted','rejected','hired') DEFAULT 'pending',
  `applied_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `applications`
--

INSERT INTO `applications` (`id`, `job_id`, `job_seeker_id`, `cover_letter`, `status`, `applied_at`) VALUES
(1, 2, 1, 'ibi ndabikunze cyaneeen', 'hired', '2026-11-29 16:55:07'),
(4, 1, 1, 'krrdkghchgcv', 'pending', '2026-11-30 07:50:54'),
(5, 3, 1, 'jasdkfghi/j.hkg,fmcv', 'shortlisted', '2026-11-30 08:18:23'),
(6, 1, 4, 'hjvdbxhj.\\vcbvmncxb\\', 'hired', '2026-12-04 13:45:45');

-- --------------------------------------------------------

--
-- Table structure for table `countries`
--

CREATE TABLE `countries` (
  `id` int(11) NOT NULL,
  `country_name` varchar(100) NOT NULL,
  `country_code` varchar(10) DEFAULT NULL,
  `flag` varchar(255) DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `countries`
--

INSERT INTO `countries` (`id`, `country_name`, `country_code`, `flag`, `status`, `created_at`) VALUES
(1, 'United States', 'US', NULL, 'active', '2026-12-14 23:06:43'),
(2, 'United Kingdom', 'GB', NULL, 'active', '2026-12-14 23:06:43'),
(3, 'Canada', 'CA', NULL, 'active', '2026-12-14 23:06:43'),
(4, 'Australia', 'AU', NULL, 'active', '2026-12-14 23:06:43'),
(5, 'Germany', 'DE', NULL, 'active', '2026-12-14 23:06:43'),
(6, 'France', 'FR', NULL, 'active', '2026-12-14 23:06:43'),
(7, 'Belgium', 'BE', NULL, 'active', '2026-12-14 23:06:43'),
(8, 'Netherlands', 'NL', NULL, 'active', '2026-12-14 23:06:43'),
(9, 'Italy', 'IT', NULL, 'active', '2026-12-14 23:06:43'),
(10, 'Spain', 'ES', NULL, 'active', '2026-12-14 23:06:43'),
(11, 'Sweden', 'SE', NULL, 'active', '2026-12-14 23:06:43'),
(12, 'Norway', 'NO', NULL, 'active', '2026-12-14 23:06:43'),
(13, 'Switzerland', 'CH', NULL, 'active', '2026-12-14 23:06:43'),
(14, 'Ireland', 'IE', NULL, 'active', '2026-12-14 23:06:43'),
(15, 'Poland', 'PL', NULL, 'active', '2026-12-14 23:06:43'),
(16, 'United Arab Emirates', 'AE', NULL, 'active', '2026-12-14 23:06:43'),
(17, 'Qatar', 'QA', NULL, 'active', '2026-12-14 23:06:43'),
(18, 'Saudi Arabia', 'SA', NULL, 'active', '2026-12-14 23:06:43'),
(19, 'Turkey', 'TR', NULL, 'active', '2026-12-14 23:06:43'),
(20, 'China', 'CN', NULL, 'active', '2026-12-14 23:06:43'),
(22, 'Japan', 'JP', NULL, 'active', '2026-12-14 23:06:43'),
(23, 'South Korea', 'KR', NULL, 'active', '2026-12-14 23:06:43'),
(24, 'South Africa', 'ZA', NULL, 'active', '2026-12-14 23:06:43'),
(26, 'Uganda', 'UG', NULL, 'active', '2026-12-14 23:06:43'),
(27, 'Tanzania', 'TZ', NULL, 'active', '2026-12-14 23:06:43'),
(28, 'Rwanda', 'RW', NULL, 'active', '2026-12-14 23:06:43'),
(29, 'New Zealand', 'NZ', NULL, 'active', '2026-12-14 23:06:43'),
(30, 'Portugal', 'PT', NULL, 'active', '2026-12-14 23:06:43');

-- --------------------------------------------------------

--
-- Table structure for table `employers`
--

CREATE TABLE `employers` (
  `id` int(11) NOT NULL,
  `employer_type` enum('Individual','Company','Organization') NOT NULL,
  `company_name` varchar(200) DEFAULT NULL,
  `contact_person` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `country` varchar(100) NOT NULL,
  `business_address` varchar(255) DEFAULT NULL,
  `industry` varchar(150) DEFAULT NULL,
  `employee_size` varchar(50) DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `registration_source` enum('Self Registered','Registered by Admin') DEFAULT 'Self Registered',
  `status` enum('pending','active','inactive','rejected') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `employers`
--

INSERT INTO `employers` (`id`, `employer_type`, `company_name`, `contact_person`, `email`, `phone`, `country`, `business_address`, `industry`, `employee_size`, `website`, `description`, `password_hash`, `registration_source`, `status`, `created_at`) VALUES
(1, 'Individual', 'Improve home', 'hatangiamana', 'emoimprov@gmail.co', '+2507800000000', 'burundi', 'goamamama', 'Education', '1 - 5', 'https://www.improv.com', 'thi busnbs  is good and locatd in rwanda', '$2y$10$UnCqyCebkw7.OlUYSEid.ewn1D.0L3bUHCr74inw4hW3GtwyW9CYq', 'Self Registered', 'active', '2026-11-29 14:39:10'),
(2, '', 'sweethome ', 'habumugishga', 'sweethome@gmail.com', '+2509867634', 'gabon', 'gobolon', NULL, '0', NULL, NULL, '', 'Self Registered', 'active', '2026-11-29 14:59:17'),
(3, 'Organization', 'swhomw', 'swewdkghcj', 'swh@gmail.com', '+2508976543', 'canada', 'nyagatare', 'Retail & Trade', '1 - 5', 'https://www.sw.com', 'kgacfg\\hxvc\\z', '$2y$10$UFUhrmOVqco0b54j6pduoet9nOZnYbS1H2/k47b9TaUE3J8GNJmZ6', 'Self Registered', 'active', '2026-11-29 15:06:18'),
(4, 'Individual', 'abc', 'mukiza', 'mukiza@gmail.com', '546754', 'Rwanda', 'kigali city', 'Healthcare', '1 - 5', 'https://www.abc.com', 'fdkaSVCXHgasfctKAS', '$2y$10$J7El0dy36pOl5QXuz8kR5uqJiJ6baJtJcmDZPqoqtSMecj0mby8eO', 'Self Registered', 'inactive', '2026-11-30 08:16:11'),
(5, 'Organization', 'ES JURU', 'es juru tss', 'esjuru@gmail.com', '+250785760929', 'Rwanda', 'bugesera', 'Education', '51 - 100', 'https://www.esjuru.com', 'chola sconday juru from bugeseefdhsdbcasdcsdc', '$2y$10$gWNT1.7vZtgbKfhOiaC7zubHjMhVlaQRycj4.wF79qcdLq9jmMYzG', 'Self Registered', 'inactive', '2026-12-06 14:43:15'),
(6, 'Organization', 'juru', 'esjurutss', 'juru@gmail.com', '346567890', 'Rwanda', 'kigali city', 'Education', '1 - 5', 'https://www.juru.com', 'fckhvdbncz;xcnb z;xcb vzxc', '$2y$10$KrljUxMYN2V4j3uuZLxz3.R5hQR.SZowmb5yG6UdvL1.cbC78COvK', 'Self Registered', '', '2026-12-06 14:46:48'),
(7, 'Organization', 'ep kabukuab', 'kabukuba primary', 'kabukuba@gmail.com', '+250787860929', 'Rwanda', 'bugssra', 'Education', '21 - 50', 'http://www.kabukuba.com', 'ausjxcgkvhbj n/m?uift,hdxnbasxjdcv myg.,cfb', '$2y$10$LE3VAZNySIQVVzsdiwyZW.QcP9sgthAfewTltRU3IjNbCl1JLFN/q', 'Self Registered', 'rejected', '2026-12-06 15:01:38'),
(8, 'Company', 'GS bihe', 'groupe scholraire bihe', 'bihe@gmail.com', '43567890', 'rwanda', 'western province', 'Education', '6 - 20', 'https://www.bihe.com', 'zudxfckvbhjnmfd lv sxv\\bkhflsdhfvbxcbvhz fsdvd', '$2y$10$rGvGrCWJnb.21Fl4iLp98eWgfPmg1jnV/BackuVpRnTC.XeICdy.O', 'Self Registered', 'rejected', '2026-12-06 18:00:40'),
(9, 'Company', 'muytovu', 'gs mutovu', 'mutovu@gmail.com', '234567', 'congo', 'kigali city', 'Healthcare', '21 - 50', 'https://www.mutovu.com', 'tqWAYXFCJVHJBKNM\';OUGYFXBC', '$2y$10$9oRPw4YzmCDN/NSSUNgcXu/V56G3/.zpR8tLHH0Ulkjk5.JorVoSK', 'Self Registered', 'active', '2026-12-06 19:24:48'),
(10, 'Company', 'kanznze', 'kanzenze', 'kanzenze@gmail.com', '35467890', 'congo', 'rubavu', 'Agriculture', '51 - 100', 'https://www.kanzenze.com', 'NSMDVNDroihsg\'reohgjk/sndv;kjsd', '$2y$10$V0.dY94t8Zv4sTFVlqaq5.dlEZQdt9H28qZFZiD.WCtAjEwkNujjK', 'Self Registered', 'active', '2026-12-06 20:59:17'),
(11, 'Individual', 'mahioko', 'kurimAHOKO', 'mahoko@gmail.com', '345678', 'Rwanda', 'kigali city', 'Information Technology', '51 - 100', 'http://www.mahoko.com', 'trdfvbhj,nm,', '$2y$10$FS20iBeRvdAdx4z33.dKq.RSQz5BjYqFXQyxSzTLGNeYS7krG6npu', 'Self Registered', 'active', '2026-12-06 21:00:40');

-- --------------------------------------------------------

--
-- Table structure for table `jobs`
--

CREATE TABLE `jobs` (
  `id` int(11) NOT NULL,
  `employer_id` int(11) NOT NULL,
  `job_title` varchar(200) NOT NULL,
  `job_category` varchar(150) NOT NULL,
  `job_description` text NOT NULL,
  `requirements` text DEFAULT NULL,
  `location` varchar(150) NOT NULL,
  `employment_type` enum('Full Time','Part Time','Contract','Temporary','Internship') NOT NULL,
  `salary` varchar(100) DEFAULT NULL,
  `application_deadline` date DEFAULT NULL,
  `status` enum('pending','published','closed','rejected') DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `jobs`
--

INSERT INTO `jobs` (`id`, `employer_id`, `job_title`, `job_category`, `job_description`, `requirements`, `location`, `employment_type`, `salary`, `application_deadline`, `status`, `created_at`) VALUES
(1, 3, 'capita', 'on site', 'managment of workers', 'umwenge\r\n\r\nubuhanga\r\n\r\nubunyangamugayo\r\ngukora cyan no gukunda umurimo', 'rwamagana', 'Contract', '2000000-3000000', '2026-12-08', 'published', '2026-11-29 15:54:15'),
(2, 3, 'IT Technician', 'on site', 'it support', 'computer and codr', 'gasabo kigali', 'Temporary', '800000', '2026-12-10', 'published', '2026-11-29 16:04:54'),
(3, 3, 'cookers', 'on ciompus', 'hsadjfgh;.ydxndfxc,vdsfgmch', 'ktrsjdfhgukdghfdktdghc,', 'burundi', 'Full Time', '100000', '2026-12-12', 'published', '2026-11-30 07:53:43'),
(4, 3, 'TEACHER', 'on site', 'rasdjfghlj.b,v', 'strudfkgh;jhk', 'KIGALI NGALI', 'Part Time', '800000', '2026-12-10', 'published', '2026-11-30 08:20:40'),
(5, 9, 'beer kepper', 'agricurtur', 'gucunga inzuki', 'hatrdiworking', 'kayonza', 'Full Time', '12344', '2026-12-10', 'published', '2026-12-06 21:46:23'),
(6, 9, 'IT Technician', 'agricurtur', 'computr manager', 'lab technician', 'kayove', 'Full Time', '34567', '2026-12-25', 'published', '2026-12-06 21:47:06'),
(7, 11, 'umufundi', 'construction', 'rtyuiopkjhbvc', 'hard working', 'rwamagana', 'Contract', '100000', '2026-12-24', 'published', '2026-12-06 21:49:04'),
(8, 11, 'capita', 'on ciompus', 'twrytuoio;jlkgbcv', ';ulyktdhsgxfhghj;kgcvbnm', 'mahoko', 'Contract', '9876', '2026-12-18', 'published', '2026-12-06 21:49:39');

-- --------------------------------------------------------

--
-- Table structure for table `job_seekers`
--

CREATE TABLE `job_seekers` (
  `id` int(11) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `gender` varchar(20) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `national_id` varchar(30) DEFAULT NULL,
  `phone` varchar(30) NOT NULL,
  `location` varchar(150) DEFAULT NULL,
  `email` varchar(150) NOT NULL,
  `education` varchar(150) DEFAULT NULL,
  `field_of_study` varchar(150) DEFAULT NULL,
  `skills` text DEFAULT NULL,
  `experience` text DEFAULT NULL,
  `preferred_category` varchar(150) DEFAULT NULL,
  `about` text DEFAULT NULL,
  `cv_path` varchar(255) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `registration_source` enum('Self Registered','Registered by Admin') DEFAULT 'Self Registered',
  `status` enum('pending','active','inactive') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `job_seekers`
--

INSERT INTO `job_seekers` (`id`, `first_name`, `last_name`, `gender`, `date_of_birth`, `national_id`, `phone`, `location`, `email`, `education`, `field_of_study`, `skills`, `experience`, `preferred_category`, `about`, `cv_path`, `password_hash`, `registration_source`, `status`, `created_at`) VALUES
(1, 'umutoniwase', 'Assia', 'Female', '1998-02-10', '2345676543234567', '+25078079080', 'rwamagana', 'asia@gmail.com', 'PhD', 'mchanical engeering', 'i love god and hard worker in general', '1 - 3 years', 'Sales & Marketing', 'good at alll in all witha ven nightborsv', 'uploads/cvs/c7102b5e8de79348025af56c2cef8b98.pdf', '$2y$10$LiVGzoHe/8kJuoX4EZsO5eOpjblKZuKDRo0SpJgGMhMxowrGXMHdq', 'Self Registered', 'active', '2026-11-29 14:23:02'),
(2, 'john', 'muhirwa', 'Male', '2026-06-30', 'i9876543245678', '+25098765432', 'burundi', 'muhirwa@gamil.com', 'Bachelor\'s Degree', 'health core', 'tsfdygyuilhjxbfvcvghjbv', '1 - 3 years', 'Hospitality', 'zdsghu/lhgfcxnvbm vvbn', 'uploads/cvs/5534acd13ea5eecef1a5025bf0cb7c53.pdf', '$2y$10$qgLZBv/Bil4sXY57.mnCO.Tf0xz9q3MMb1xUNUyjVZvqdnREouiq2', 'Self Registered', 'active', '2026-11-30 07:47:05'),
(3, 'kagame', 'poul', 'Male', '2026-11-10', '2345676543234567654', '+2546578960929', 'gasabo kigali', 'kagam@gmail.com', 'PhD', 'health core', 'security bass', 'Less than 1 year', 'Other', 'wytrdjfvmxhsdaywsthdxgfncvmghlyotufvcmfngxdshwy5rtdjcgf', 'uploads/cvs/f1a5b149968facbf131739db9fafc89a.pdf', '$2y$10$k1SizxDe1xnVfd.yKMlqc.6R.Wmzq3FY1pafA3cW6EujSu3AoLqXK', 'Self Registered', 'active', '2026-12-04 13:42:53'),
(4, 'niyodusenga', 'rambert', 'Female', '2026-07-01', 'i987654324567864', '+250780000977', 'bugesera', 'ramba@gmail.com', 'Diploma', 'computere', 'qwshdfjhbvmcnxdfsgdhfx', 'No experience', 'Education', 'wutshdxngcylufvn', 'uploads/cvs/10a32f43f9e8fc242b643679c5c73b64.pdf', '$2y$10$vnN7lOVHGn56x39/HDaGJ.DrpLzSSCO5cz4PUneDgP7QeOXybIBve', 'Self Registered', 'inactive', '2026-12-04 13:44:41');

-- --------------------------------------------------------

--
-- Table structure for table `visa_applications`
--

CREATE TABLE `visa_applications` (
  `id` int(11) NOT NULL,
  `application_number` varchar(30) NOT NULL,
  `job_seeker_id` int(11) DEFAULT NULL,
  `country_id` int(11) NOT NULL,
  `applicant_name` varchar(150) NOT NULL,
  `applicant_email` varchar(150) NOT NULL,
  `applicant_phone` varchar(30) NOT NULL,
  `visa_type` varchar(100) NOT NULL,
  `travel_purpose` text DEFAULT NULL,
  `service_fee` decimal(12,2) DEFAULT NULL,
  `currency` varchar(10) NOT NULL DEFAULT 'RWF',
  `application_status` enum('submitted','under_review','processing','documents_required','approved','rejected','completed','cancelled') NOT NULL DEFAULT 'submitted',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `visa_applications`
--

INSERT INTO `visa_applications` (`id`, `application_number`, `job_seeker_id`, `country_id`, `applicant_name`, `applicant_email`, `applicant_phone`, `visa_type`, `travel_purpose`, `service_fee`, `currency`, `application_status`, `created_at`, `updated_at`) VALUES
(1, 'KIMO-VISA-2026-8BD42041', NULL, 3, 'Habiyakare justin', 'habiyakare@gmail.com', '0787524601', 'Tourist Visa', 'Nifuje kuba najya  Canada kubera amahirwe menshi antegererjr yo', '300000.00', 'RWF', 'submitted', '2026-12-14 23:09:50', '2026-12-15 00:44:19'),
(2, 'KIMO-VISA-2026-1776B917', NULL, 5, 'Mutuyimana david', 'david@gmail.com', '654348499377', 'Work Visa', '', '200000.00', 'RWF', 'approved', '2026-12-14 23:47:05', '2026-12-15 02:24:09'),
(4, 'KIMO-VISA-2026-E1C0E601', NULL, 22, 'mugaekazi monique', 'mugabekazi@gmail.com', '34567898765', 'Work Visa', 'work visa grantd', '1000000.00', 'RWF', 'under_review', '2026-12-15 04:23:27', '2026-12-15 04:24:54'),
(5, 'KIMO-VISA-2026-819193C5', NULL, 14, 'Ndinayo Davide', 'ndinayo@gmail.com', '078854281648', 'Student Visa', 'Ok I checked and verified', '300000.00', 'RWF', 'completed', '2026-12-15 10:33:55', '2026-12-15 10:48:06'),
(6, 'KIMO-VISA-2026-72692B43', NULL, 28, 'kirabo ghslain', 'ghslainkirabo@gmail.com', '0793547662', 'Business Visa', 'bfgxchjhkljvhgvbnm,.jjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj', '400000.00', 'RWF', 'submitted', '2026-12-15 12:33:54', '2026-12-15 12:35:14');

-- --------------------------------------------------------

--
-- Table structure for table `visa_application_document_requests`
--

CREATE TABLE `visa_application_document_requests` (
  `id` int(11) NOT NULL,
  `visa_application_id` int(11) NOT NULL,
  `document_type_id` int(11) NOT NULL,
  `request_status` enum('requested','uploaded','approved','rejected') NOT NULL DEFAULT 'requested',
  `admin_note` text DEFAULT NULL,
  `requested_by` int(11) DEFAULT NULL,
  `requested_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `visa_application_document_requests`
--

INSERT INTO `visa_application_document_requests` (`id`, `visa_application_id`, `document_type_id`, `request_status`, `admin_note`, `requested_by`, `requested_at`, `updated_at`) VALUES
(9, 4, 12, 'uploaded', NULL, 1, '2026-12-15 04:25:21', '2026-12-15 04:26:12'),
(10, 4, 11, 'uploaded', NULL, 1, '2026-12-15 04:25:21', '2026-12-15 04:26:28'),
(11, 4, 13, 'uploaded', NULL, 1, '2026-12-15 04:25:21', '2026-12-15 04:26:42'),
(12, 4, 14, 'uploaded', NULL, 1, '2026-12-15 04:25:21', '2026-12-15 04:26:56'),
(13, 4, 10, 'uploaded', NULL, 1, '2026-12-15 04:25:21', '2026-12-15 04:27:08'),
(14, 4, 9, 'uploaded', NULL, 1, '2026-12-15 04:25:21', '2026-12-15 04:27:21'),
(15, 5, 11, 'approved', NULL, 1, '2026-12-15 10:37:24', '2026-12-15 10:44:09'),
(16, 5, 14, 'approved', NULL, 1, '2026-12-15 10:37:24', '2026-12-15 10:44:34'),
(17, 5, 15, 'approved', NULL, 1, '2026-12-15 10:37:24', '2026-12-15 10:44:19'),
(18, 5, 22, 'approved', NULL, 1, '2026-12-15 10:50:01', '2026-12-15 10:53:44'),
(19, 6, 12, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(20, 6, 11, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(21, 6, 10, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(22, 6, 4, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(23, 6, 3, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(24, 6, 1, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(25, 6, 2, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(26, 6, 15, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57'),
(27, 6, 26, 'requested', NULL, 1, '2026-12-15 12:39:57', '2026-12-15 12:39:57');

-- --------------------------------------------------------

--
-- Table structure for table `visa_documents`
--

CREATE TABLE `visa_documents` (
  `id` int(11) NOT NULL,
  `visa_application_id` int(11) NOT NULL,
  `document_type` varchar(100) NOT NULL,
  `original_file_name` varchar(255) NOT NULL,
  `stored_file_name` varchar(255) NOT NULL,
  `file_path` varchar(255) NOT NULL,
  `file_type` varchar(50) NOT NULL,
  `file_size` int(11) NOT NULL,
  `document_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `admin_id` int(11) DEFAULT NULL,
  `admin_note` text DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `visa_documents`
--

INSERT INTO `visa_documents` (`id`, `visa_application_id`, `document_type`, `original_file_name`, `stored_file_name`, `file_path`, `file_type`, `file_size`, `document_status`, `admin_id`, `admin_note`, `reviewed_at`, `uploaded_at`) VALUES
(9, 4, 'Business License', 'KIMO_Applicant_CV_6 (2).pdf', '09c49d34860af8fe72dae62a97249901697fd8d604b748e1.pdf', 'uploads/visa_documents/09c49d34860af8fe72dae62a97249901697fd8d604b748e1.pdf', 'application/pdf', 251299, 'rejected', 1, 'not this', '2026-12-15 06:31:19', '2026-12-15 04:26:12'),
(10, 4, 'Business Registration Certificate', 'plafo done.pdf', '0af55f18c54bb5cc9b273aa27d31ff7ff42cb5f6b06ed2fc.pdf', 'uploads/visa_documents/0af55f18c54bb5cc9b273aa27d31ff7ff42cb5f6b06ed2fc.pdf', 'application/pdf', 995606, 'approved', 1, NULL, '2026-12-15 06:31:05', '2026-12-15 04:26:28'),
(11, 4, 'Academic Certificates', 'plafo done.pdf', 'c22f9609c7ed30b0824f59030e3cdcdf579d6734a052a4e2.pdf', 'uploads/visa_documents/c22f9609c7ed30b0824f59030e3cdcdf579d6734a052a4e2.pdf', 'application/pdf', 995606, 'approved', 1, NULL, '2026-12-15 06:30:58', '2026-12-15 04:26:42'),
(12, 4, 'School Admission Letter', 'CamScanner 05-20-2026 11.56 (1).pdf', '8828a45754fd252ed659138bfc40d14430ce0d6433a3ec74.pdf', 'uploads/visa_documents/8828a45754fd252ed659138bfc40d14430ce0d6433a3ec74.pdf', 'application/pdf', 478579, 'approved', 1, NULL, '2026-12-15 06:30:51', '2026-12-15 04:26:56'),
(13, 4, 'Employment Contract', 'Umwalimu Sacco cc1_compressed.pdf', '95424158edddbc7f26fe729a66f47c221d9956741e0cc37b.pdf', 'uploads/visa_documents/95424158edddbc7f26fe729a66f47c221d9956741e0cc37b.pdf', 'application/pdf', 111994, 'approved', 1, NULL, '2026-12-15 06:30:43', '2026-12-15 04:27:08'),
(14, 4, 'Employment Letter', 'CamScanner 09-29-2026 15.42.pdf', '16c72398fc0f080ce7458349d12b5d80f18211a9adb7784c.pdf', 'uploads/visa_documents/16c72398fc0f080ce7458349d12b5d80f18211a9adb7784c.pdf', 'application/pdf', 899468, 'approved', 1, NULL, '2026-12-15 06:30:22', '2026-12-15 04:27:21'),
(15, 4, 'Business License', 'KIMO_Applicant_CV_6 (3).pdf', '3c392c44e8678fa7b89a31367f2b26a58ab0cbaa510481da.pdf', 'uploads/visa_documents/3c392c44e8678fa7b89a31367f2b26a58ab0cbaa510481da.pdf', 'application/pdf', 251299, 'pending', NULL, NULL, NULL, '2026-12-15 04:31:54'),
(16, 5, 'Business Registration Certificate', 'KIMO_Applicant_CV_6 (3).pdf', 'b4c82695997dcf7c89b58033c0aba61069e956327dc88690.pdf', 'uploads/visa_documents/b4c82695997dcf7c89b58033c0aba61069e956327dc88690.pdf', 'application/pdf', 251299, 'approved', 1, NULL, '2026-12-15 02:44:09', '2026-12-15 10:39:22'),
(17, 5, 'School Admission Letter', 'KIMO_Applicant_CV_6 (2).pdf', 'fa1be2bd176c56e7cca1ce1b079490c85569c5153ae98d96.pdf', 'uploads/visa_documents/fa1be2bd176c56e7cca1ce1b079490c85569c5153ae98d96.pdf', 'application/pdf', 251299, 'approved', 1, NULL, '2026-12-15 02:44:34', '2026-12-15 10:39:35'),
(18, 5, 'Invitation Letter', 'ICYANGOMBWA CYEREKANA KO UMUNTU YAKATIWE CYANGWA ATAKATIWE N\'INKIKO - B250907083421AR7F.pdf', '141f7982a444e04d3262cb2ef9f61f6b7006d1b65d8c343d.pdf', 'uploads/visa_documents/141f7982a444e04d3262cb2ef9f61f6b7006d1b65d8c343d.pdf', 'application/pdf', 251299, 'approved', 1, NULL, '2026-12-15 02:44:19', '2026-12-15 10:39:50'),
(19, 5, 'Medical Report', 'KIMO_Applicant_CV_6 (3).pdf', '90898c4b395935a1bfba2944a84cf3479301eb478b9beb8a.pdf', 'uploads/visa_documents/90898c4b395935a1bfba2944a84cf3479301eb478b9beb8a.pdf', 'application/pdf', 251299, 'rejected', 1, 'not this pleas', '2026-12-15 02:51:35', '2026-12-15 10:50:24'),
(20, 5, 'Medical Report', 'KIMO_Applicant_CV_6 (3).pdf', 'a136e90d750a9c2958acbed3842315f9dc113d07eed69d2c.pdf', 'uploads/visa_documents/a136e90d750a9c2958acbed3842315f9dc113d07eed69d2c.pdf', 'application/pdf', 251299, 'approved', 1, NULL, '2026-12-15 02:53:44', '2026-12-15 10:51:49');

-- --------------------------------------------------------

--
-- Table structure for table `visa_document_types`
--

CREATE TABLE `visa_document_types` (
  `id` int(11) NOT NULL,
  `document_name` varchar(150) NOT NULL,
  `category` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `visa_document_types`
--

INSERT INTO `visa_document_types` (`id`, `document_name`, `category`, `description`, `status`, `created_at`) VALUES
(1, 'Passport Copy', 'Identity', 'Clear copy of the passport information page.', 'active', '2026-12-15 02:51:29'),
(2, 'Passport-size Photo', 'Identity', 'Recent passport-size photograph.', 'active', '2026-12-15 02:51:29'),
(3, 'National ID Copy', 'Identity', 'Copy of national identity card.', 'active', '2026-12-15 02:51:29'),
(4, 'Birth Certificate', 'Identity', 'Official birth certificate where required.', 'active', '2026-12-15 02:51:29'),
(5, 'Bank Statement', 'Financial', 'Recent bank statements showing financial capacity.', 'active', '2026-12-15 02:51:29'),
(6, 'Bank Balance Certificate', 'Financial', 'Official bank certificate showing account balance.', 'active', '2026-12-15 02:51:29'),
(7, 'Sponsorship Letter', 'Financial', 'Letter from a person or organization sponsoring the trip.', 'active', '2026-12-15 02:51:29'),
(8, 'Sponsor ID or Passport', 'Financial', 'Identification document of the financial sponsor.', 'active', '2026-12-15 02:51:29'),
(9, 'Employment Letter', 'Employment', 'Letter confirming current employment.', 'active', '2026-12-15 02:51:29'),
(10, 'Employment Contract', 'Employment', 'Copy of JOB employment contract.', 'active', '2026-12-15 02:51:29'),
(11, 'Business Registration Certificate', 'Business', 'Official business registration document.', 'active', '2026-12-15 02:51:29'),
(12, 'Business License', 'Business', 'Valid business operating license where required.', 'active', '2026-12-15 02:51:29'),
(13, 'Academic Certificates', 'Education', 'Relevant academic certificates.', 'active', '2026-12-15 02:51:29'),
(14, 'School Admission Letter', 'Education', 'Official admission letter from an educational institution.', 'active', '2026-12-15 02:51:29'),
(15, 'Invitation Letter', 'Invitation', 'Invitation letter from a host or organization.', 'active', '2026-12-15 02:51:29'),
(16, 'Hotel Reservation', 'Travel', 'Accommodation booking or reservation.', 'active', '2026-12-15 02:51:29'),
(17, 'Flight Itinerary', 'Travel', 'Proposed flight itinerary or travel booking.', 'active', '2026-12-15 02:51:29'),
(18, 'Travel Insurance', 'Travel', 'Travel insurance certificate where required.', 'active', '2026-12-15 02:51:29'),
(19, 'Marriage Certificate', 'Family', 'Official marriage certificate where relevant.', 'active', '2026-12-15 02:51:29'),
(20, 'Proof of Relationship', 'Family', 'Documents proving relationship with the host.', 'active', '2026-12-15 02:51:29'),
(21, 'Police Clearance Certificate', 'Legal', 'Police clearance certificate where required.', 'active', '2026-12-15 02:51:29'),
(22, 'Medical Report', 'Medical', 'Medical report where required.', 'active', '2026-12-15 02:51:29'),
(23, 'Medical Appointment Letter', 'Medical', 'Confirmation of a medical appointment.', 'active', '2026-12-15 02:51:29'),
(24, 'Work Permit', 'Employment', 'Work permit or authorization where required.', 'active', '2026-12-15 02:51:29'),
(25, 'Other Supporting Document', 'Other', 'Additional document requested by KIMO administrator.', 'active', '2026-12-15 02:51:29'),
(26, 'climinal record', 'Legal', 'good character crtificate', 'active', '2026-12-15 02:58:05');

-- --------------------------------------------------------

--
-- Table structure for table `visa_payments`
--

CREATE TABLE `visa_payments` (
  `id` int(11) NOT NULL,
  `visa_application_id` int(11) NOT NULL,
  `amount_due` decimal(12,2) NOT NULL,
  `amount_paid` decimal(12,2) NOT NULL,
  `payment_method` enum('mtn_momo','airtel_money','bank','other') NOT NULL,
  `receipt_name` varchar(150) NOT NULL,
  `transaction_reference` varchar(150) NOT NULL,
  `payment_date` date NOT NULL,
  `proof_file` varchar(255) NOT NULL,
  `payment_status` enum('awaiting_confirmation','confirmed','rejected') NOT NULL DEFAULT 'awaiting_confirmation',
  `admin_id` int(11) DEFAULT NULL,
  `admin_note` text DEFAULT NULL,
  `verified_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `visa_payments`
--

INSERT INTO `visa_payments` (`id`, `visa_application_id`, `amount_due`, `amount_paid`, `payment_method`, `receipt_name`, `transaction_reference`, `payment_date`, `proof_file`, `payment_status`, `admin_id`, `admin_note`, `verified_at`, `created_at`) VALUES
(2, 2, '200000.00', '23333.00', 'airtel_money', '345678909876976', '8765467897543', '2026-12-01', 'uploads/visa_payments/6e76770de2f0c8e552a80a8725ea7402e34237f924e6e89e.pdf', 'confirmed', 1, 'ok', '2026-12-15 04:22:45', '2026-12-15 02:20:05'),
(3, 1, '300000.00', '150000.00', 'mtn_momo', '76543', '87654', '2026-12-10', 'uploads/visa_payments/904978fe03d658e32efdc65fba1a232454a6386c0dd94e76.pdf', 'rejected', 1, 'scam', '2026-12-15 04:32:07', '2026-12-15 02:22:03'),
(5, 4, '1000000.00', '800000.00', 'mtn_momo', '5676434556', '8986755', '2026-12-14', 'uploads/visa_payments/1f6f2f8975b3b8882d67020c03c93dcf485f8a049297ec31.pdf', 'confirmed', 1, 'yes well recieved', '2026-12-15 06:29:51', '2026-12-15 04:28:29'),
(6, 5, '300000.00', '200000.00', 'mtn_momo', '23456789', '09876543', '2026-12-14', 'uploads/visa_payments/bcf5773b8ca0fcf6d5a4eb4ae9f932f7e8dc110a1f556086.pdf', 'confirmed', 1, 'goodx', '2026-12-15 02:43:50', '2026-12-15 10:40:43'),
(7, 5, '100000.00', '100000.00', 'mtn_momo', '34567890987687654', '87654678977654', '2026-12-15', 'uploads/visa_payments/fe2eb4d20edce6dbdcac9165e74fd6077b063d18745cff96.pdf', 'confirmed', 1, NULL, '2026-12-15 02:47:49', '2026-12-15 10:46:57'),
(8, 6, '400000.00', '100000.00', 'mtn_momo', 'kirabo', '3456789', '2026-12-04', 'uploads/visa_payments/e28214c6e9eff59c8af0dee7209c3041b83719db7fbd2099.pdf', 'confirmed', 1, 'ysss', '2026-12-15 04:38:48', '2026-12-15 12:38:10'),
(9, 6, '300000.00', '100000.00', 'mtn_momo', 'kirabo', '3456789', '2026-12-04', 'uploads/visa_payments/115e7a3675af9236d270cec6d94fbbd6982b49cec6124fa6.pdf', 'awaiting_confirmation', NULL, NULL, NULL, '2026-12-15 12:39:02'),
(10, 6, '300000.00', '100000.00', 'mtn_momo', 'kirabo', '3456789', '2026-12-04', 'uploads/visa_payments/664551c8b2cd06664da317cd6e764f2a7c5712a491e15bca.pdf', 'awaiting_confirmation', NULL, NULL, NULL, '2026-12-15 12:40:11');

-- --------------------------------------------------------

--
-- Table structure for table `visa_status_history`
--

CREATE TABLE `visa_status_history` (
  `id` int(11) NOT NULL,
  `visa_application_id` int(11) NOT NULL,
  `old_status` varchar(50) DEFAULT NULL,
  `new_status` varchar(50) NOT NULL,
  `status_note` text DEFAULT NULL,
  `changed_by` int(11) DEFAULT NULL,
  `changed_by_role` enum('admin','system') NOT NULL DEFAULT 'admin',
  `changed_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `visa_status_history`
--

INSERT INTO `visa_status_history` (`id`, `visa_application_id`, `old_status`, `new_status`, `status_note`, `changed_by`, `changed_by_role`, `changed_at`) VALUES
(1, 1, NULL, 'submitted', 'Visa assistance application submitted successfully.', NULL, 'system', '2026-12-14 23:09:50'),
(2, 2, NULL, 'submitted', 'Visa assistance application submitted successfully.', NULL, 'system', '2026-12-14 23:47:05'),
(4, 2, 'submitted', 'processing', NULL, 1, 'admin', '2026-12-15 02:23:23'),
(5, 2, 'processing', 'approved', NULL, 1, 'admin', '2026-12-15 02:24:09'),
(7, 4, NULL, 'submitted', 'Visa assistance application submitted successfully.', NULL, 'system', '2026-12-15 04:23:27'),
(8, 4, 'submitted', 'under_review', NULL, 1, 'admin', '2026-12-15 04:24:54'),
(9, 5, NULL, 'submitted', 'Visa assistance application submitted successfully.', NULL, 'system', '2026-12-15 10:33:55'),
(10, 5, 'submitted', 'approved', NULL, 1, 'admin', '2026-12-15 10:45:27'),
(11, 5, 'approved', 'processing', NULL, 1, 'admin', '2026-12-15 10:46:01'),
(12, 5, 'processing', 'completed', NULL, 1, 'admin', '2026-12-15 10:48:06'),
(13, 6, NULL, 'submitted', 'Visa assistance application submitted successfully.', NULL, 'system', '2026-12-15 12:33:54');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `applications`
--
ALTER TABLE `applications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_application` (`job_id`,`job_seeker_id`),
  ADD KEY `job_seeker_id` (`job_seeker_id`);

--
-- Indexes for table `countries`
--
ALTER TABLE `countries`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_country_name` (`country_name`);

--
-- Indexes for table `employers`
--
ALTER TABLE `employers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `jobs`
--
ALTER TABLE `jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `employer_id` (`employer_id`);

--
-- Indexes for table `job_seekers`
--
ALTER TABLE `job_seekers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `visa_applications`
--
ALTER TABLE `visa_applications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_application_number` (`application_number`),
  ADD KEY `fk_visa_job_seeker` (`job_seeker_id`),
  ADD KEY `fk_visa_country` (`country_id`);

--
-- Indexes for table `visa_application_document_requests`
--
ALTER TABLE `visa_application_document_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_application_document` (`visa_application_id`,`document_type_id`),
  ADD KEY `fk_request_document_type` (`document_type_id`),
  ADD KEY `fk_request_admin` (`requested_by`);

--
-- Indexes for table `visa_documents`
--
ALTER TABLE `visa_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_visa_document_application` (`visa_application_id`),
  ADD KEY `fk_visa_document_admin` (`admin_id`);

--
-- Indexes for table `visa_document_types`
--
ALTER TABLE `visa_document_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_document_name` (`document_name`);

--
-- Indexes for table `visa_payments`
--
ALTER TABLE `visa_payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_visa_payment_application` (`visa_application_id`),
  ADD KEY `fk_visa_payment_admin` (`admin_id`);

--
-- Indexes for table `visa_status_history`
--
ALTER TABLE `visa_status_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_visa_history_application` (`visa_application_id`),
  ADD KEY `fk_visa_history_admin` (`changed_by`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `applications`
--
ALTER TABLE `applications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `countries`
--
ALTER TABLE `countries`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=31;

--
-- AUTO_INCREMENT for table `employers`
--
ALTER TABLE `employers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `jobs`
--
ALTER TABLE `jobs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `job_seekers`
--
ALTER TABLE `job_seekers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `visa_applications`
--
ALTER TABLE `visa_applications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `visa_application_document_requests`
--
ALTER TABLE `visa_application_document_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=28;

--
-- AUTO_INCREMENT for table `visa_documents`
--
ALTER TABLE `visa_documents`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT for table `visa_document_types`
--
ALTER TABLE `visa_document_types`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=27;

--
-- AUTO_INCREMENT for table `visa_payments`
--
ALTER TABLE `visa_payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `visa_status_history`
--
ALTER TABLE `visa_status_history`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `applications`
--
ALTER TABLE `applications`
  ADD CONSTRAINT `applications_ibfk_1` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `applications_ibfk_2` FOREIGN KEY (`job_seeker_id`) REFERENCES `job_seekers` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `jobs`
--
ALTER TABLE `jobs`
  ADD CONSTRAINT `jobs_ibfk_1` FOREIGN KEY (`employer_id`) REFERENCES `employers` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `visa_applications`
--
ALTER TABLE `visa_applications`
  ADD CONSTRAINT `fk_visa_country` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`),
  ADD CONSTRAINT `fk_visa_job_seeker` FOREIGN KEY (`job_seeker_id`) REFERENCES `job_seekers` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `visa_application_document_requests`
--
ALTER TABLE `visa_application_document_requests`
  ADD CONSTRAINT `fk_request_admin` FOREIGN KEY (`requested_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_request_document_type` FOREIGN KEY (`document_type_id`) REFERENCES `visa_document_types` (`id`),
  ADD CONSTRAINT `fk_request_visa_application` FOREIGN KEY (`visa_application_id`) REFERENCES `visa_applications` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `visa_documents`
--
ALTER TABLE `visa_documents`
  ADD CONSTRAINT `fk_visa_document_admin` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_visa_document_application` FOREIGN KEY (`visa_application_id`) REFERENCES `visa_applications` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `visa_payments`
--
ALTER TABLE `visa_payments`
  ADD CONSTRAINT `fk_visa_payment_admin` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_visa_payment_application` FOREIGN KEY (`visa_application_id`) REFERENCES `visa_applications` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `visa_status_history`
--
ALTER TABLE `visa_status_history`
  ADD CONSTRAINT `fk_visa_history_admin` FOREIGN KEY (`changed_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_visa_history_application` FOREIGN KEY (`visa_application_id`) REFERENCES `visa_applications` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
