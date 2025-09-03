<script>
    // এই ফাংশনটি রেজিস্ট্রেশন ফর্মের সাবমিট ইভেন্ট হ্যান্ডেল করবে
    const registerForm = document.getElementById('registerForm');
    registerForm.addEventListener('submit', async function(e) {
        e.preventDefault(); // ফর্ম সাবমিটের ডিফল্ট আচরণ বন্ধ করা

        const username = document.getElementById('register-username').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm-password').value;

        // পাসওয়ার্ড এবং নিশ্চিত পাসওয়ার্ড মেলানো
        if (password !== confirmPassword) {
            alert('❌ পাসওয়ার্ড দুটি মেলেনি!');
            return;
        }

        try {
            // ডেটা ব্যাকএন্ড সার্ভারে পাঠানো
            const response = await fetch('http://localhost:5000/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    fullName: username, 
                    username: username, 
                    email: email, 
                    password: password 
                })
            });

            const data = await response.json();

            // সার্ভার থেকে প্রাপ্ত প্রতিক্রিয়া (response) হ্যান্ডেল করা
            if (response.ok) {
                alert('✅ রেজিস্ট্রেশন সফল হয়েছে! এখন লগইন করুন।');
                // রেজিস্ট্রেশন সফল হলে লগইন ফর্মে নিয়ে যাওয়া
                window.location.href = 'index.html';
            } else {
                alert(data.message || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।');
            }
        } catch (error) {
            alert('❌ সার্ভারের সাথে সংযোগ সমস্যা: ' + error.message);
        }
    });

    // এই ফাংশনটি লগইন ফর্মের সাবমিট ইভেন্ট হ্যান্ডেল করবে (আপনার লগইন লজিক)
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            // আপনার লগইন কোড এখানে থাকবে...
        });
    }
</script>