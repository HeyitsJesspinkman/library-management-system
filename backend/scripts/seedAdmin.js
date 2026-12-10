/**
 * Secure Admin Account Setup Script (Supabase)
 *
 * Usage: node scripts/seedAdmin.js
 *
 * Requires backend/.env with:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   ADMIN_EMAIL (optional, default admin@library.com)
 *   ADMIN_PASSWORD (optional, default Admin@123456)
 *   ADMIN_NAME (optional)
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@library.com').toLowerCase().trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123456';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Library Admin';

async function seedAdmin() {
  try {
    // Check if admin already exists
    const { data: existing, error: fetchError } = await supabase
      .from('users')
      .select('id, name, email, role')
      .eq('email', ADMIN_EMAIL)
      .maybeSingle();

    if (fetchError) {
      console.error('Error checking existing user:', fetchError.message);
      process.exit(1);
    }

    if (existing) {
      if (existing.role === 'admin') {
        console.log('Admin account already exists:');
        console.log(`  Email: ${existing.email}`);
        console.log(`  Name:  ${existing.name}`);
        console.log('No changes made.');
        process.exit(0);
      } else {
        // Upgrade to admin
        const { error: updateError } = await supabase
          .from('users')
          .update({ role: 'admin' })
          .eq('id', existing.id);

        if (updateError) {
          console.error('Error upgrading user:', updateError.message);
          process.exit(1);
        }

        console.log('Existing user upgraded to admin:');
        console.log(`  Email: ${existing.email}`);
        process.exit(0);
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(ADMIN_PASSWORD, salt);

    // Create admin
    const { data: admin, error } = await supabase
      .from('users')
      .insert({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password_hash,
        role: 'admin',
      })
      .select('id, name, email, role')
      .single();

    if (error) {
      console.error('Error creating admin:', error.message);
      process.exit(1);
    }

    console.log('========================================');
    console.log('Admin account created successfully!');
    console.log('========================================');
    console.log(`Name:     ${admin.name}`);
    console.log(`Email:    ${admin.email}`);
    console.log(`Password: ${ADMIN_PASSWORD}`);
    console.log(`Role:     ${admin.role}`);
    console.log('========================================');
    console.log('IMPORTANT: Change this password after first login!');
    console.log('========================================');

    process.exit(0);
  } catch (err) {
    console.error('Unexpected error:', err.message);
    process.exit(1);
  }
}

seedAdmin();
