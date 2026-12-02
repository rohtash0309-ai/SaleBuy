import { useEffect, useState } from "react";
import "./Profile.css";

function Profile() {

  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");

  const loggedInUser = JSON.parse(
    localStorage.getItem("salebuyUser")
  );

  const userId = loggedInUser ? loggedInUser.id : null;

  useEffect(() => {

    if (!userId) {
      setMessage("Please login first.");
      return;
    }

    fetch(`https://salebuy-z53f.onrender.com/api/users/${userId}`)
      .then((response) => {

        if (!response.ok) {
          throw new Error("Profile not found");
        }

        return response.json();

      })
      .then((data) => {

        setUser(data);

      })
      .catch((error) => {

        console.log("Profile loading failed:", error);
        setMessage("Unable to load profile.");

      });

  }, [userId]);

  return (
    <div className="profile-page">

      <div className="profile-container">

        <div className="profile-card">

          <h1>My Profile</h1>

          {!userId ? (

            <p>{message}</p>

          ) : user ? (

            <>

              <div className="profile-info">

                <div className="profile-label">
                  Name
                </div>

                <div className="profile-value">
                  {user.name}
                </div>

              </div>

              <div className="profile-info">

                <div className="profile-label">
                  Email
                </div>

                <div className="profile-value">
                  {user.email}
                </div>

              </div>

              <div className="profile-info">

                <div className="profile-label">
                  Phone
                </div>

                <div className="profile-value">
                  {user.phone}
                </div>

              </div>

              <div className="profile-info">

                <div className="profile-label">
                  Role
                </div>

                <div className="profile-value">

                  <span className="role-badge">
                    {user.role}
                  </span>

                </div>

              </div>

            </>

          ) : (

            <p>
              {message || "Loading profile..."}
            </p>

          )}

        </div>

      </div>

    </div>
  );
}

export default Profile;